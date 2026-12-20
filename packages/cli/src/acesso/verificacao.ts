import { pt, type Textos } from "../textos/index.js";
import type { Banco } from "./banco.js";
import { type Comando, separarComandos } from "./sql.js";
import { type Assercao, type Caso, errosDoPostgres, lerMarcacao, lerTap } from "./tap.js";

export interface ArquivoDeTeste {
  caminho: string;
  sql: string;
}

export interface TabelaComDono {
  nome: string;
  rls: boolean;
}

export interface Problema {
  tabela?: string;
  mensagem: string;
  pedidoDeCorrecao: string;
}

export interface ResultadoAcesso {
  tabelas: TabelaComDono[];
  /** Asserções marcadas que passaram na rodada normal e falharam na mutação certa, por tabela. */
  conferidas: Map<string, Assercao[]>;
  problemas: Problema[];
}

export interface OpcoesDeAcesso {
  /**
   * SQL que roda no começo de toda transação, antes dos testes. Serve para
   * aplicar migrações que o `supabase start` não aplica, como as do Drizzle,
   * sem deixar nada no banco.
   */
  preparo?: string;
  /**
   * Se o app tem dados com dono (contas em que cada um vê o seu). Sem isso,
   * como num app só com formulário aberto, não ter tabela com dono é o
   * esperado, e a verificação confere só a Row Level Security. Padrão: true.
   */
  exigirDono?: boolean;
  /** A língua das mensagens. Padrão: português. */
  textos?: Textos;
}

type Mutacao = "sem-rls" | "sem-politicas";

/*
 * Uma tabela "tem dono" se aponta para auth.users, se alguma política dela usa
 * auth.uid() ou se alguma coluna tem auth.uid() como padrão. Só a chave
 * estrangeira não basta: o Lovable gerou `user_id uuid default auth.uid()`
 * sem referência nenhuma. Tabela marcada nos testes também entra, mais abaixo.
 * Dono indireto (via perfis) ainda não é detectado.
 */
const SQL_TABELAS = `
select c.relname || '|' || c.relrowsecurity || '|' || (
  exists (
    select 1 from pg_constraint k
    join pg_class r on r.oid = k.confrelid
    join pg_namespace rn on rn.oid = r.relnamespace
    where k.conrelid = c.oid and k.contype = 'f' and rn.nspname = 'auth' and r.relname = 'users'
  ) or exists (
    select 1 from pg_policies p
    where p.schemaname = 'public' and p.tablename = c.relname
      and coalesce(p.qual, '') || coalesce(p.with_check, '') like '%auth.uid()%'
  ) or exists (
    select 1 from pg_attrdef d
    where d.adrelid = c.oid and pg_get_expr(d.adbin, d.adrelid) like '%auth.uid()%'
  )
) || '|' || exists (
  select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname
)
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p');
`;

interface Tabela extends TabelaComDono {
  dono: boolean;
  politicas: boolean;
}

function lerTabelas(saida: string): Tabela[] {
  return saida
    .split(/\r?\n/)
    .map((linha) => linha.trim().split("|"))
    .filter((partes) => (partes.length === 3 || partes.length === 4) && partes[0])
    .map(([nome = "", rls, dono, politicas = "true"]) => ({
      nome,
      rls: rls === "true",
      dono: dono === "true",
      politicas: politicas === "true",
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome));
}

/*
 * Tabela sem dono, com RLS e sem política nenhuma fica fechada para quem usa a
 * API: só funções do banco a usam (um código de acesso, um limite de envios).
 * Não existe teste "permitido" honesto para ela, então só o "negado" é pedido.
 */
const fechada = (tabela: Tabela | undefined) =>
  tabela?.rls === true && !tabela.politicas && !tabela.dono;

const literal = (texto: string) => `'${texto.replaceAll("'", "''")}'`;

const SENTINELA = "alinhavo-mutacao-aplicada";
const REPETICAO_INICIO = "alinhavo-repeticao-inicio";
const REPETICAO_FIM = "alinhavo-repeticao-fim";

/** Tira da saída o que a repetição sem mutação imprimiu e conta as repetições completas. */
function separarRepeticoes(saida: string): { saida: string; repeticoes: number } {
  const linhas: string[] = [];
  let dentro = false;
  let repeticoes = 0;
  for (const linha of saida.split(/\r?\n/)) {
    const limpa = linha.trim();
    if (limpa === REPETICAO_INICIO) dentro = true;
    else if (limpa === REPETICAO_FIM) {
      dentro = false;
      repeticoes++;
    } else if (!dentro) linhas.push(linha);
  }
  return { saida: linhas.join("\n"), repeticoes };
}

/*
 * Os testes costumam rodar como `authenticated`, que não pode mexer na tabela.
 * A mutação volta para o usuário da sessão, aplica a mudança e devolve o papel
 * de antes, sem tocar no request.jwt.claims.
 */
function sqlDaMutacao(mutacao: Mutacao, tabela: string): string {
  const mudanca =
    mutacao === "sem-rls"
      ? `execute format('alter table public.%I disable row level security', ${literal(tabela)});`
      : `for p in select policyname from pg_policies
    where schemaname = 'public' and tablename = ${literal(tabela)}
  loop
    execute format('drop policy %I on public.%I', p.policyname, ${literal(tabela)});
  end loop;`;
  return `do $alinhavo$
declare papel text := current_user; p record;
begin
  perform set_config('role', 'none', true);
  ${mudanca}
  perform set_config('role', papel, true);
end
$alinhavo$;
select '${SENTINELA}';`;
}

function marcacoesDoComando(comando: Comando) {
  return comando.literais.flatMap((texto) => {
    const marcacao = lerMarcacao(texto);
    return marcacao ? [{ descricao: texto.trim(), ...marcacao }] : [];
  });
}

/*
 * Na rodada normal, o arquivo roda inteiro dentro de uma transação desfeita.
 * Nas rodadas com mutação, só o comando de cada asserção marcada roda com a
 * regra removida, entre um savepoint e o rollback para ele. Assim uma
 * asserção só conta como conferida se ela mesma reagir à mudança, e não
 * porque um comando anterior, já sem a regra, mexeu nos dados.
 *
 * O rollback também desfaz o que a asserção faria normalmente (o insert de um
 * "permitido", por exemplo). Por isso ela roda de novo logo depois, sem
 * mutação, e a saída dessa repetição é descartada: o estado para os comandos
 * seguintes fica igual ao da rodada normal.
 */
function montarExecucao(
  arquivo: ArquivoDeTeste,
  preparo: string,
  mutacao?: { tipo: Mutacao; tabela: string; caso: Caso },
): { sql: string; envolvidos: Set<string> } {
  const envolvidos = new Set<string>();
  let corpo = arquivo.sql;
  if (mutacao) {
    corpo = separarComandos(arquivo.sql)
      .map((comando) => {
        const alvos = marcacoesDoComando(comando).filter(
          (m) => m.tabela === mutacao.tabela && m.caso === mutacao.caso,
        );
        if (alvos.length === 0) return comando.texto;
        for (const alvo of alvos) envolvidos.add(alvo.descricao);
        const texto = comando.texto.endsWith(";") ? comando.texto : `${comando.texto};`;
        return `savepoint alinhavo_mutacao;
${sqlDaMutacao(mutacao.tipo, mutacao.tabela)}
${texto}
rollback to savepoint alinhavo_mutacao;
select '${REPETICAO_INICIO}';
${texto}
select '${REPETICAO_FIM}';`;
      })
      .join("\n");
  }
  return { sql: `begin;\n${preparo}\n${PGTAP}\n${corpo}\nrollback;\n`, envolvidos };
}

/*
 * O `supabase test db` liga o pgTAP antes de rodar os testes, e a documentação
 * do Supabase ensina a escrever os testes sem essa linha. Sem ela aqui, um teste
 * que passa no `supabase test db` pararia com "function plan(integer) does not
 * exist". Fica dentro da transação, então o rollback desfaz.
 */
export const PGTAP = "create extension if not exists pgtap with schema extensions;";

interface Rodada {
  arquivo: ArquivoDeTeste;
  assercoes: Assercao[];
  erros: string[];
}

// Descrições podem se repetir; a chave conta a ocorrência para casar as rodadas.
function chaves(assercoes: Assercao[]): Map<string, Assercao> {
  const vistas = new Map<string, number>();
  const resultado = new Map<string, Assercao>();
  for (const assercao of assercoes) {
    const n = (vistas.get(assercao.descricao) ?? 0) + 1;
    vistas.set(assercao.descricao, n);
    resultado.set(`${assercao.descricao}#${n}`, assercao);
  }
  return resultado;
}

function problemaDaMutacao(
  caso: Caso,
  assercao: Assercao,
  arquivo: ArquivoDeTeste,
  tabela: string,
  t: Textos,
): Omit<Problema, "tabela"> {
  const { descricao } = assercao;
  if (caso === "negado") {
    return {
      mensagem: t.acesso.negadoVazio(descricao, tabela),
      pedidoDeCorrecao: t.acesso.negadoVazioPedido(descricao, arquivo.caminho, tabela),
    };
  }
  return {
    mensagem: t.acesso.permitidoVazio(descricao, tabela),
    pedidoDeCorrecao: t.acesso.permitidoVazioPedido(descricao, arquivo.caminho, tabela),
  };
}

export async function verificarAcesso(
  banco: Banco,
  arquivos: ArquivoDeTeste[],
  opcoes: OpcoesDeAcesso = {},
): Promise<ResultadoAcesso> {
  const preparo = opcoes.preparo ?? "";
  const t = opcoes.textos ?? pt;
  const problemas: Problema[] = [];
  const conferidas = new Map<string, Assercao[]>();

  const catalogo = await banco.executar(`begin;\n${preparo}\n${SQL_TABELAS}\nrollback;\n`);
  const errosDoPreparo = preparo ? errosDoPostgres(catalogo.erros) : [];
  const [erroDoPreparo] = errosDoPreparo;
  if (erroDoPreparo) {
    problemas.push({
      mensagem: t.acesso.migracoesQuebradas(erroDoPreparo),
      pedidoDeCorrecao: t.acesso.migracoesQuebradasPedido(erroDoPreparo),
    });
    return { tabelas: [], conferidas, problemas };
  }
  const todas = lerTabelas(catalogo.saida);

  // No Supabase, toda tabela de public fica exposta pela API com a chave
  // pública. Sem RLS, ela está aberta, tenha dono ou não.
  for (const tabela of todas.filter((t) => !t.rls)) {
    problemas.push({
      tabela: tabela.nome,
      mensagem: t.acesso.rlsDesligada(tabela.nome),
      pedidoDeCorrecao: t.acesso.rlsDesligadaPedido(tabela.nome),
    });
  }

  const semDono = (): Problema => ({
    mensagem: t.acesso.semDono,
    pedidoDeCorrecao: t.acesso.semDonoPedido,
  });

  const exigirDono = opcoes.exigirDono ?? true;

  if (arquivos.length === 0) {
    const comDono = todas.filter((t) => t.dono);
    if (comDono.length > 0) {
      problemas.push({
        mensagem: t.acesso.semTestes,
        pedidoDeCorrecao: comDono.map(({ nome }) => t.acesso.pedidoDeTestes(nome)).join("\n\n"),
      });
    } else if (exigirDono) {
      problemas.push(semDono());
    }
    return { tabelas: comDono.map(({ nome, rls }) => ({ nome, rls })), conferidas, problemas };
  }

  // Rodada normal: tudo precisa passar.
  const normais: Rodada[] = [];
  for (const arquivo of arquivos) {
    const { saida, erros } = await banco.executar(montarExecucao(arquivo, preparo).sql);
    const rodada = { arquivo, assercoes: lerTap(saida), erros: errosDoPostgres(erros) };
    normais.push(rodada);
    // Depois do primeiro erro o Postgres recusa o resto da transação, e os
    // erros seguintes ("current transaction is aborted") só repetem o mesmo fato.
    const [erro] = rodada.erros;
    if (erro) {
      problemas.push({
        mensagem: t.acesso.testeParou(arquivo.caminho, erro),
        pedidoDeCorrecao: t.acesso.testeParouPedido(arquivo.caminho, erro),
      });
    }
    for (const assercao of rodada.assercoes.filter((a) => !a.ok)) {
      const tabela = assercao.marcacao?.tabela;
      problemas.push({
        ...(tabela && { tabela }),
        mensagem: t.acesso.testeFalhou(assercao.descricao),
        pedidoDeCorrecao: t.acesso.testeFalhouPedido(assercao.descricao, arquivo.caminho, tabela),
      });
    }
  }

  const marcadasNosTestes = new Set(
    normais.flatMap((r) => r.assercoes.flatMap((a) => (a.marcacao ? [a.marcacao.tabela] : []))),
  );
  for (const nome of marcadasNosTestes) {
    if (nome.includes(".")) {
      problemas.push({
        tabela: nome,
        mensagem: t.acesso.outroSchema(nome),
        pedidoDeCorrecao: t.acesso.outroSchemaPedido(nome),
      });
    } else if (!todas.some((tabela) => tabela.nome === nome)) {
      problemas.push({
        tabela: nome,
        mensagem: t.acesso.tabelaInexistente(nome),
        pedidoDeCorrecao: t.acesso.tabelaInexistentePedido(nome),
      });
    }
  }

  const tabelas: TabelaComDono[] = todas
    .filter((t) => t.dono || marcadasNosTestes.has(t.nome))
    .map(({ nome, rls }) => ({ nome, rls }));
  if (tabelas.length === 0 && exigirDono) problemas.push(semDono());

  for (const tabela of tabelas) {
    const marcadas = (caso: Caso) =>
      normais.flatMap((r) =>
        r.assercoes
          .filter((a) => a.marcacao?.tabela === tabela.nome && a.marcacao.caso === caso)
          .map((assercao) => ({ rodada: r, assercao })),
      );
    const permitidas = marcadas("permitido");
    const negadas = marcadas("negado");

    const semPermitido = fechada(todas.find(({ nome }) => nome === tabela.nome));
    const faltam = [
      ...(permitidas.length === 0 && !semPermitido ? [t.acesso.faltaPermitido] : []),
      ...(negadas.length === 0 ? [t.acesso.faltaNegado] : []),
    ];
    if (faltam.length > 0) {
      problemas.push({
        tabela: tabela.nome,
        mensagem: t.acesso.faltaCaso(tabela.nome, faltam),
        pedidoDeCorrecao: semPermitido
          ? t.acesso.pedidoDeTestesDeFechada(tabela.nome)
          : t.acesso.pedidoDeTestes(tabela.nome),
      });
    }

    // Sem RLS ligada, a mutação não tem o que desligar. O problema já foi apontado.
    if (!tabela.rls) continue;

    const confirmadas: Assercao[] = [];
    // Tirar as políticas de uma tabela que não tem nenhuma não muda nada.
    const mutacoes: [Mutacao, Caso, typeof negadas][] = [["sem-rls", "negado", negadas]];
    if (!semPermitido) mutacoes.push(["sem-politicas", "permitido", permitidas]);
    for (const [mutacao, caso, lista] of mutacoes) {
      const passaram = lista.filter(({ assercao }) => assercao.ok);
      const arquivosEnvolvidos = [...new Set(passaram.map(({ rodada }) => rodada.arquivo))];
      for (const arquivo of arquivosEnvolvidos) {
        const execucao = montarExecucao(arquivo, preparo, {
          tipo: mutacao,
          tabela: tabela.nome,
          caso,
        });
        const bruta = await banco.executar(execucao.sql);
        const { saida, repeticoes } = separarRepeticoes(bruta.saida);
        const erros = bruta.erros;
        const aplicadas = saida.split(/\r?\n/).filter((l) => l.trim() === SENTINELA).length;
        const comandosEnvolvidos = (execucao.sql.match(/^savepoint alinhavo_mutacao;/gm) ?? [])
          .length;
        // Se alguma mutação ou repetição não chegou ao fim, a transação abortou
        // e as asserções seguintes sumiram da saída. Sumir aqui não é reagir.
        if (aplicadas < comandosEnvolvidos || repeticoes < comandosEnvolvidos) {
          problemas.push({
            tabela: tabela.nome,
            mensagem: t.acesso.mutacaoFalhou(
              tabela.nome,
              arquivo.caminho,
              errosDoPostgres(erros)[0],
            ),
            pedidoDeCorrecao: t.acesso.mutacaoFalhouPedido,
          });
          continue;
        }

        const mutada = chaves(lerTap(saida));
        const normal = chaves(normais.find((r) => r.arquivo === arquivo)?.assercoes ?? []);
        for (const [chave, assercao] of normal) {
          if (
            !assercao.ok ||
            assercao.marcacao?.tabela !== tabela.nome ||
            assercao.marcacao.caso !== caso
          ) {
            continue;
          }
          if (!execucao.envolvidos.has(assercao.descricao)) {
            problemas.push({
              tabela: tabela.nome,
              mensagem: t.acesso.assercaoPerdida(assercao.descricao, arquivo.caminho),
              pedidoDeCorrecao: t.acesso.assercaoPerdidaPedido(assercao.descricao, arquivo.caminho),
            });
            continue;
          }
          // Sem a linha no resultado, a asserção deu erro. Como só ela rodou
          // com a regra removida, o erro veio da mudança: ela reagiu.
          const depois = mutada.get(chave);
          if (!depois?.ok) {
            if (!confirmadas.includes(assercao)) confirmadas.push(assercao);
            continue;
          }
          problemas.push({
            tabela: tabela.nome,
            ...problemaDaMutacao(caso, assercao, arquivo, tabela.nome, t),
          });
        }
      }
    }
    if (confirmadas.length > 0) conferidas.set(tabela.nome, confirmadas);
  }

  return { tabelas, conferidas, problemas };
}
