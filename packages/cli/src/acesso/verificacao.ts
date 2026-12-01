import type { Banco } from "./banco.js";
import { type Assercao, type Caso, errosDoPostgres, lerTap } from "./tap.js";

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
  /** Asserções marcadas que passaram nas três rodadas, por tabela. */
  conferidas: Map<string, Assercao[]>;
  problemas: Problema[];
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
)
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p');
`;

interface Tabela extends TabelaComDono {
  dono: boolean;
}

function lerTabelas(saida: string): Tabela[] {
  return saida
    .split(/\r?\n/)
    .map((linha) => linha.trim().split("|"))
    .filter((partes) => partes.length === 3 && partes[0])
    .map(([nome = "", rls, dono]) => ({ nome, rls: rls === "true", dono: dono === "true" }))
    .sort((a, b) => a.nome.localeCompare(b.nome));
}

const identificador = (nome: string) => `"${nome.replaceAll('"', '""')}"`;
const literal = (texto: string) => `'${texto.replaceAll("'", "''")}'`;

function sqlDaMutacao(mutacao: Mutacao, tabela: string): string {
  if (mutacao === "sem-rls") {
    return `alter table public.${identificador(tabela)} disable row level security;`;
  }
  return `do $alinhavo$
declare p record;
begin
  for p in select policyname from pg_policies
    where schemaname = 'public' and tablename = ${literal(tabela)}
  loop
    execute format('drop policy %I on public.%I', p.policyname, ${literal(tabela)});
  end loop;
end
$alinhavo$;`;
}

/*
 * Tudo roda dentro de uma transação desfeita no fim, inclusive a mutação. O
 * begin e o rollback do próprio arquivo de teste só geram avisos, e o banco
 * volta ao que era em qualquer caso.
 */
function montarExecucao(arquivo: ArquivoDeTeste, mutacao?: { tipo: Mutacao; tabela: string }) {
  const preparo = mutacao ? sqlDaMutacao(mutacao.tipo, mutacao.tabela) : "";
  return `begin;\n${preparo}\n${arquivo.sql}\nrollback;\n`;
}

interface Rodada {
  arquivo: ArquivoDeTeste;
  assercoes: Assercao[];
  erros: string[];
}

async function rodar(
  banco: Banco,
  arquivo: ArquivoDeTeste,
  mutacao?: { tipo: Mutacao; tabela: string },
): Promise<Rodada> {
  const { saida, erros } = await banco.executar(montarExecucao(arquivo, mutacao));
  return { arquivo, assercoes: lerTap(saida), erros: errosDoPostgres(erros) };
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

const pedidoDeTestes = (tabela: string) =>
  `Crie em supabase/tests um teste pgTAP para a tabela ${tabela} que entra como um usuário (set local role authenticated e request.jwt.claims) e confere duas coisas: o que ele consegue fazer com as próprias linhas e o que ele não consegue fazer com as linhas de outro usuário. Comece a descrição de cada asserção com "alinhavo: ${tabela} permitido" ou "alinhavo: ${tabela} negado", seguido do que ela confere. Precisa existir pelo menos uma asserção de cada tipo, e cada uma tem que falhar se a regra de acesso for removida.`;

function problemaDaMutacao(
  caso: Caso,
  assercao: Assercao,
  arquivo: ArquivoDeTeste,
  tabela: string,
  depois: Assercao | undefined,
): Omit<Problema, "tabela"> {
  const teste = `O teste "${assercao.descricao}" em ${arquivo.caminho}`;
  if (!depois) {
    return {
      mensagem: `Não deu para confirmar o teste "${assercao.descricao}": quando a regra de acesso de ${tabela} foi removida, o arquivo parou antes de chegar nele.`,
      pedidoDeCorrecao: `${teste} não chega a rodar quando a regra de acesso da tabela ${tabela} é removida, porque algum comando antes dele dá erro. Envolva as operações que podem ser bloqueadas em throws_ok ou lives_ok, para o arquivo rodar até o fim nos dois casos.`,
    };
  }
  if (caso === "negado") {
    return {
      mensagem: `O teste "${assercao.descricao}" continua passando com a Row Level Security de ${tabela} desligada, então ele não confere bloqueio nenhum.`,
      pedidoDeCorrecao: `${teste} passa mesmo quando a tabela ${tabela} fica sem Row Level Security. Reescreva a asserção para que ela tente, como um usuário, ler ou alterar uma linha de outro usuário e confirme que não conseguiu. Ela precisa falhar se a regra de acesso for removida. Se a asserção confere outra regra que não é de acesso (horário, formato, duplicidade), mantenha o teste e só tire o "alinhavo:" do começo da descrição.`,
    };
  }
  return {
    mensagem: `O teste "${assercao.descricao}" continua passando sem nenhuma política em ${tabela}, então ele não confere que o dono consegue usar os próprios dados.`,
    pedidoDeCorrecao: `${teste} passa mesmo quando a tabela ${tabela} fica sem nenhuma política de acesso. Reescreva a asserção para que ela leia ou altere, como um usuário, uma linha dele mesmo e confirme o resultado. Um lives_ok sozinho não basta: quando a política bloqueia um update ou delete, o comando não dá erro, só não muda nada. Confira o valor gravado depois, com is() ou results_eq(). A asserção precisa falhar se a política que libera o dono for removida.`,
  };
}

export async function verificarAcesso(
  banco: Banco,
  arquivos: ArquivoDeTeste[],
): Promise<ResultadoAcesso> {
  const problemas: Problema[] = [];
  const conferidas = new Map<string, Assercao[]>();

  const todas = lerTabelas((await banco.executar(SQL_TABELAS)).saida);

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

  if (arquivos.length === 0) {
    const comDono = todas.filter((t) => t.dono);
    problemas.push(
      comDono.length === 0
        ? semDono()
        : {
            mensagem: "Não existe nenhum teste do banco em supabase/tests.",
            pedidoDeCorrecao: comDono.map((t) => pedidoDeTestes(t.nome)).join("\n\n"),
          },
    );
    return { tabelas: comDono.map(({ nome, rls }) => ({ nome, rls })), conferidas, problemas };
  }

  // Rodada normal: tudo precisa passar.
  const normais: Rodada[] = [];
  for (const arquivo of arquivos) {
    const rodada = await rodar(banco, arquivo);
    normais.push(rodada);
    for (const erro of rodada.erros) {
      problemas.push({
        mensagem: `O teste ${arquivo.caminho} parou com erro: ${erro}`,
        pedidoDeCorrecao: `O arquivo ${arquivo.caminho} para no meio com o erro "${erro}". Corrija o teste para que ele rode até o fim, sem apagar nenhuma asserção.`,
      });
    }
    for (const assercao of rodada.assercoes.filter((a) => !a.ok)) {
      const tabela = assercao.marcacao?.tabela;
      problemas.push({
        ...(tabela && { tabela }),
        mensagem: `O teste "${assercao.descricao}" falhou.`,
        pedidoDeCorrecao: `O teste "${assercao.descricao}" em ${arquivo.caminho} falha ao rodar no banco. Descubra se o erro está na política de acesso${tabela ? ` da tabela ${tabela}` : ""} ou no teste e corrija. Não apague nem afrouxe o teste só para ele passar.`,
      });
    }
  }

  const marcadasNosTestes = new Set(
    normais.flatMap((r) => r.assercoes.flatMap((a) => (a.marcacao ? [a.marcacao.tabela] : []))),
  );
  for (const nome of marcadasNosTestes) {
    if (!todas.some((t) => t.nome === nome)) {
      problemas.push({
        tabela: nome,
        mensagem: `Os testes marcam a tabela ${nome}, que não existe no schema public.`,
        pedidoDeCorrecao: `Os testes em supabase/tests usam "alinhavo: ${nome}" na descrição, mas não existe tabela public.${nome}. Corrija o nome na marcação para o nome real da tabela.`,
      });
    }
  }

  const tabelas: TabelaComDono[] = todas
    .filter((t) => t.dono || marcadasNosTestes.has(t.nome))
    .map(({ nome, rls }) => ({ nome, rls }));
  if (tabelas.length === 0) problemas.push(semDono());

  for (const tabela of tabelas) {
    const marcadas = (caso: Caso) =>
      normais.flatMap((r) =>
        r.assercoes
          .filter((a) => a.marcacao?.tabela === tabela.nome && a.marcacao.caso === caso)
          .map((assercao) => ({ rodada: r, assercao })),
      );
    const permitidas = marcadas("permitido");
    const negadas = marcadas("negado");

    const faltam = [
      permitidas.length === 0 && '"permitido" (o dono consegue usar os próprios dados)',
      negadas.length === 0 && '"negado" (outra pessoa não consegue)',
    ].filter(Boolean);
    if (faltam.length > 0) {
      problemas.push({
        tabela: tabela.nome,
        mensagem: `A tabela ${tabela.nome} não tem teste do caso ${faltam.join(" nem do caso ")}.`,
        pedidoDeCorrecao: pedidoDeTestes(tabela.nome),
      });
    }

    // Sem RLS ligada, a mutação não tem o que desligar. O problema já foi apontado.
    if (!tabela.rls) continue;

    const confirmadas: Assercao[] = [];
    const mutacoes: [Mutacao, Caso, typeof negadas][] = [
      ["sem-rls", "negado", negadas],
      ["sem-politicas", "permitido", permitidas],
    ];
    for (const [mutacao, caso, lista] of mutacoes) {
      const passaram = lista.filter(({ assercao }) => assercao.ok);
      const arquivosEnvolvidos = [...new Set(passaram.map(({ rodada }) => rodada.arquivo))];
      for (const arquivo of arquivosEnvolvidos) {
        const normal = chaves(normais.find((r) => r.arquivo === arquivo)?.assercoes ?? []);
        const mutada = chaves(
          (await rodar(banco, arquivo, { tipo: mutacao, tabela: tabela.nome })).assercoes,
        );
        for (const [chave, assercao] of normal) {
          if (
            !assercao.ok ||
            assercao.marcacao?.tabela !== tabela.nome ||
            assercao.marcacao.caso !== caso
          ) {
            continue;
          }
          const depois = mutada.get(chave);
          if (depois && !depois.ok) {
            if (!confirmadas.includes(assercao)) confirmadas.push(assercao);
            continue;
          }
          problemas.push({
            tabela: tabela.nome,
            ...problemaDaMutacao(caso, assercao, arquivo, tabela.nome, depois),
          });
        }
      }
    }
    if (confirmadas.length > 0) conferidas.set(tabela.nome, confirmadas);
  }

  return { tabelas, conferidas, problemas };
}
