import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import type { Banco } from "../src/acesso/banco.js";
import { bancoDoSupabaseLocal, lerArquivosDeTeste } from "../src/acesso/index.js";
import { type ArquivoDeTeste, verificarAcesso } from "../src/acesso/verificacao.js";

/*
 * Roda contra o banco do projeto de exemplo. Precisa do Docker e de
 * `npx supabase db start` dentro de exemplos/agendamento-supabase. Cada caso
 * parte do teste correto do exemplo e estraga uma parte dele, do jeito que uma
 * ferramenta de IA poderia estragar, para ver se a verificação percebe.
 */

const exemplo = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../exemplos/agendamento-supabase",
);

const NAO_VE = "alinhavo: agendamentos negado, Ana não vê o agendamento do Bruno";
const VE_O_SEU = "alinhavo: agendamentos permitido, Ana vê só o próprio agendamento";

describe.skipIf(!process.env.ALINHAVO_TESTE_SUPABASE)("testes de acesso no Supabase local", () => {
  let banco: Banco;
  let original: ArquivoDeTeste;

  beforeAll(async () => {
    banco = await bancoDoSupabaseLocal(exemplo);
    const [arquivo] = lerArquivosDeTeste(exemplo);
    if (!arquivo) throw new Error("O exemplo ficou sem arquivo de teste.");
    original = arquivo;
  });

  // Troca a asserção que tem a descrição dada por outra, mantendo a descrição.
  function trocarAssercao(descricao: string, nova: string): ArquivoDeTeste {
    const posicao = original.sql.indexOf(descricao);
    const inicio = original.sql.lastIndexOf("\nselect ", posicao) + 1;
    const fim = original.sql.indexOf(");", posicao) + 2;
    if (posicao < 0 || inicio < 1 || fim < 2) {
      throw new Error(`Não achei a asserção "${descricao}".`);
    }
    return { ...original, sql: original.sql.slice(0, inicio) + nova + original.sql.slice(fim) };
  }

  it("aprova o exemplo como está", async () => {
    const { problemas, conferidas } = await verificarAcesso(banco, [original]);
    expect(problemas).toEqual([]);
    expect(conferidas.get("agendamentos")).toHaveLength(6);
  });

  it("pega teste de bloqueio que não testa nada", async () => {
    const arquivo = trocarAssercao(NAO_VE, `select ok(true, '${NAO_VE}');`);
    const { problemas } = await verificarAcesso(banco, [arquivo]);
    expect(problemas.map((p) => p.mensagem)).toEqual([
      `O teste "${NAO_VE}" continua passando com a Row Level Security de agendamentos desligada, então ele não confere bloqueio nenhum.`,
    ]);
  });

  it("pega teste do dono que não testa nada", async () => {
    const arquivo = trocarAssercao(VE_O_SEU, `select ok(true, '${VE_O_SEU}');`);
    const { problemas } = await verificarAcesso(banco, [arquivo]);
    expect(problemas.map((p) => p.mensagem)).toEqual([
      expect.stringContaining(`"${VE_O_SEU}" continua passando sem nenhuma política`),
    ]);
  });

  it("pega política que deixa todo mundo ler", async () => {
    const frouxa = `drop policy "Cliente vê os próprios agendamentos" on public.agendamentos;
create policy "Todo mundo vê" on public.agendamentos for select using (true);
`;
    const { problemas } = await verificarAcesso(banco, [
      { ...original, sql: frouxa + original.sql },
    ]);
    const mensagens = problemas.map((p) => p.mensagem);
    expect(mensagens).toContain(`O teste "${NAO_VE}" falhou.`);
    expect(mensagens).toContain(`O teste "${VE_O_SEU}" falhou.`);
  });

  it("pega tentativa feita num comando solto antes da asserção", async () => {
    // Estilo que o Lovable gerou: tenta alterar, volta a ser postgres e só
    // então confere. Com a mutação só na asserção, a conferência passa sozinha.
    const descricao = "alinhavo: agendamentos negado, Ana não altera o agendamento do Bruno";
    const sql = original.sql.replace(
      /with alterados as \([\s\S]*?Ana não altera o agendamento do Bruno'\n\);/,
      `update public.agendamentos set observacao = 'mexi'
  where id = '10000000-0000-0000-0000-00000000000b';
reset role;
select is(
  (select observacao from public.agendamentos where id = '10000000-0000-0000-0000-00000000000b'),
  null,
  '${descricao}'
);
set local role authenticated;`,
    );
    expect(sql).not.toBe(original.sql);

    const { problemas } = await verificarAcesso(banco, [{ ...original, sql }]);

    expect(problemas.map((p) => p.mensagem)).toEqual([
      `O teste "${descricao}" continua passando com a Row Level Security de agendamentos desligada, então ele não confere bloqueio nenhum.`,
    ]);
  });

  it("pega inserção bloqueada sem throws_ok, que derruba o resto do arquivo", async () => {
    const descricao = "alinhavo: agendamentos negado, Ana não marca agendamento em nome do Bruno";
    const arquivo = trocarAssercao(
      descricao,
      `insert into public.agendamentos (cliente_id, inicio)
  values ('00000000-0000-0000-0000-00000000000b', now());
select ok(true, '${descricao}');`,
    );
    const { problemas } = await verificarAcesso(banco, [arquivo]);
    expect(problemas.map((p) => p.mensagem)).toContainEqual(
      expect.stringContaining("parou com erro: new row violates row-level security policy"),
    );
  });
});
