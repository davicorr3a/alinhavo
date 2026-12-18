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

const DENTRO_DA_ASSERCAO =
  "A tentativa de acesso precisa acontecer dentro da própria asserção: use throws_ok para o que deve ser bloqueado e, para update e delete, is() sobre um with ... returning que conta as linhas afetadas. Não faça a tentativa num comando solto antes da asserção.";

const SO_AS_PROPRIAS =
  "O banco pode já ter outros dados: confira só as linhas que o próprio teste criou, e não o total da tabela.";

const pedidoDeTestes = (tabela: string) =>
  `Crie em supabase/tests um teste pgTAP para a tabela ${tabela} que entra como um usuário (set local role authenticated e request.jwt.claims) e confere duas coisas: o que ele consegue fazer com as próprias linhas e o que ele não consegue fazer com as linhas de outro usuário. Comece a descrição de cada asserção com "alinhavo: ${tabela} permitido" ou "alinhavo: ${tabela} negado", seguido do que ela confere, escrita como texto fixo entre aspas simples. Precisa existir pelo menos uma asserção de cada tipo, e cada uma tem que falhar se a regra de acesso for removida. ${DENTRO_DA_ASSERCAO} ${SO_AS_PROPRIAS}`;

const pedidoDeTestesDeFechada = (tabela: string) =>
  `A tabela ${tabela} não tem nenhuma política de acesso, então só funções do banco a usam. Crie em supabase/tests um teste pgTAP que entra como um usuário (set local role authenticated e request.jwt.claims) e como visitante (set local role anon) e confere que nenhum dos dois lê, cria, altera ou apaga linhas dela. Comece a descrição de cada asserção com "alinhavo: ${tabela} negado", seguido do que ela confere, escrita como texto fixo entre aspas simples. Cada asserção tem que falhar se a Row Level Security da tabela for desligada. ${DENTRO_DA_ASSERCAO}`;

function problemaDaMutacao(
  caso: Caso,
  assercao: Assercao,
  arquivo: ArquivoDeTeste,
  tabela: string,
): Omit<Problema, "tabela"> {
  const teste = `O teste "${assercao.descricao}" em ${arquivo.caminho}`;
  if (caso === "negado") {
    return {
      mensagem: `O teste "${assercao.descricao}" continua passando com a Row Level Security de ${tabela} desligada, então ele não confere bloqueio nenhum.`,
      pedidoDeCorrecao: `${teste} passa mesmo quando a tabela ${tabela} fica sem Row Level Security durante a asserção. Reescreva a asserção para que ela tente, como um usuário, ler ou alterar uma linha de outro usuário e confirme que não conseguiu. ${DENTRO_DA_ASSERCAO} Se a asserção confere outra regra que não é de acesso (horário, formato, duplicidade), mantenha o teste e só tire o "alinhavo:" do começo da descrição.`,
    };
  }
  return {
    mensagem: `O teste "${assercao.descricao}" continua passando sem nenhuma política em ${tabela}, então ele não confere que o dono consegue usar os próprios dados.`,
    pedidoDeCorrecao: `${teste} passa mesmo quando a tabela ${tabela} fica sem nenhuma política de acesso durante a asserção. Reescreva a asserção para que ela leia ou altere, como um usuário, uma linha dele mesmo e confirme o resultado. Um lives_ok sozinho não basta: quando a política bloqueia um update ou delete, o comando não dá erro, só não muda nada. Confira o resultado com is() ou results_eq(). A asserção precisa falhar se a política que libera o dono for removida.`,
  };
}

export async function verificarAcesso(
  banco: Banco,
  arquivos: ArquivoDeTeste[],
  opcoes: OpcoesDeAcesso = {},
): Promise<ResultadoAcesso> {
  const preparo = opcoes.preparo ?? "";
  const problemas: Problema[] = [];
  const conferidas = new Map<string, Assercao[]>();

  const catalogo = await banco.executar(`begin;\n${preparo}\n${SQL_TABELAS}\nrollback;\n`);
  const errosDoPreparo = preparo ? errosDoPostgres(catalogo.erros) : [];
  if (errosDoPreparo.length > 0) {
    problemas.push({
      mensagem: `Não consegui aplicar as migrações do projeto no banco local: ${errosDoPreparo[0]}. Se o banco local já tem essas tabelas, rode "supabase db reset" e tente de novo.`,
      pedidoDeCorrecao: `As migrações do banco não rodam do começo num banco vazio. O primeiro erro foi "${errosDoPreparo[0]}". Corrija as migrações para que elas criem o banco inteiro, na ordem, sem depender de nada criado à mão.`,
    });
    return { tabelas: [], conferidas, problemas };
  }
  const todas = lerTabelas(catalogo.saida);

  // No Supabase, toda tabela de public fica exposta pela API com a chave
  // pública. Sem RLS, ela está aberta, tenha dono ou não.
  for (const tabela of todas.filter((t) => !t.rls)) {
    problemas.push({
      tabela: tabela.nome,
      mensagem: `A tabela ${tabela.nome} está com a Row Level Security desligada: qualquer pessoa com a chave pública lê e altera tudo.`,
      pedidoDeCorrecao: `Ative a Row Level Security na tabela ${tabela.nome} e crie políticas que liberem só o necessário. Se ela guarda dados de usuários, cada um só pode ler, criar, alterar e apagar as próprias linhas. ${pedidoDeTestes(tabela.nome)}`,
    });
  }

  const semDono = (): Problema => ({
    mensagem:
      "Não achei nenhuma tabela com dono (ligada a auth.users ou com política que usa auth.uid()), então não deu para conferir quem pode ver cada registro.",
    pedidoDeCorrecao:
      "Garanta que toda tabela com dados de um usuário tenha uma coluna que referencia auth.users(id), como user_id uuid not null references auth.users(id), e políticas de Row Level Security que comparem essa coluna com auth.uid().",
  });

  const exigirDono = opcoes.exigirDono ?? true;

  if (arquivos.length === 0) {
    const comDono = todas.filter((t) => t.dono);
    if (comDono.length > 0) {
      problemas.push({
        mensagem: "Não existe nenhum teste do banco em supabase/tests.",
        pedidoDeCorrecao: comDono.map((t) => pedidoDeTestes(t.nome)).join("\n\n"),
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
        mensagem: `O teste ${arquivo.caminho} parou com erro: ${erro}. O que vem depois desse ponto no arquivo não rodou.`,
        pedidoDeCorrecao: `O arquivo ${arquivo.caminho} para no meio com o erro "${erro}". Corrija o teste para que ele rode até o fim, sem apagar nenhuma asserção.`,
      });
    }
    for (const assercao of rodada.assercoes.filter((a) => !a.ok)) {
      const tabela = assercao.marcacao?.tabela;
      problemas.push({
        ...(tabela && { tabela }),
        mensagem: `O teste "${assercao.descricao}" falhou.`,
        pedidoDeCorrecao: `O teste "${assercao.descricao}" em ${arquivo.caminho} falha ao rodar no banco. Descubra se o erro está na política de acesso${tabela ? ` da tabela ${tabela}` : ""} ou no teste e corrija. Se o teste conta todas as linhas da tabela, ele quebra quando o banco já tem dados: conte só as linhas que ele mesmo criou. Não apague nem afrouxe o teste só para ele passar.`,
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
        mensagem: `Os testes marcam a tabela ${nome}, mas a verificação só confere tabelas do schema public.`,
        pedidoDeCorrecao: `Os testes em supabase/tests usam "alinhavo: ${nome}" na descrição. Só as tabelas do schema public levam essa marcação. Tire o "alinhavo: ${nome} permitido" ou "negado" do começo dessas descrições e deixe as asserções como estão: elas continuam valendo no supabase test db.`,
      });
    } else if (!todas.some((t) => t.nome === nome)) {
      problemas.push({
        tabela: nome,
        mensagem: `Os testes marcam a tabela ${nome}, que não existe no schema public.`,
        pedidoDeCorrecao: `Os testes em supabase/tests usam "alinhavo: ${nome}" na descrição, mas não existe tabela public.${nome}. Se o nome está errado, corrija para o nome real da tabela. Se a tabela é de outro schema, como a storage.objects dos arquivos, tire o "alinhavo:" dessas descrições: só as tabelas do schema public levam a marcação, e as asserções continuam valendo sem ela.`,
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

    const semPermitido = fechada(todas.find((t) => t.nome === tabela.nome));
    const faltam = [
      permitidas.length === 0 &&
        !semPermitido &&
        '"permitido" (o dono consegue usar os próprios dados)',
      negadas.length === 0 && '"negado" (outra pessoa não consegue)',
    ].filter(Boolean);
    if (faltam.length > 0) {
      problemas.push({
        tabela: tabela.nome,
        mensagem: `A tabela ${tabela.nome} não tem teste do caso ${faltam.join(" nem do caso ")}.`,
        pedidoDeCorrecao: semPermitido
          ? pedidoDeTestesDeFechada(tabela.nome)
          : pedidoDeTestes(tabela.nome),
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
            mensagem: `Não consegui remover a regra de acesso de ${tabela.nome} para conferir os testes de ${arquivo.caminho}: ${errosDoPostgres(erros)[0] ?? "erro desconhecido"}`,
            pedidoDeCorrecao:
              "Isso é uma falha da verificação, não do app. Rode de novo e, se continuar, abra uma issue no Alinhavo com esta mensagem.",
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
              mensagem: `Não achei no arquivo ${arquivo.caminho} o comando da asserção "${assercao.descricao}".`,
              pedidoDeCorrecao: `Em ${arquivo.caminho}, escreva a descrição da asserção "${assercao.descricao}" como texto fixo entre aspas simples, dentro do próprio comando da asserção, sem montar o texto com format() ou concatenação.`,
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
            ...problemaDaMutacao(caso, assercao, arquivo, tabela.nome),
          });
        }
      }
    }
    if (confirmadas.length > 0) conferidas.set(tabela.nome, confirmadas);
  }

  return { tabelas, conferidas, problemas };
}
