import { describe, expect, it } from "vitest";
import type { Banco } from "../src/acesso/banco.js";
import { type ArquivoDeTeste, verificarAcesso } from "../src/acesso/verificacao.js";

type Rodada = "normal" | "sem-rls" | "sem-politicas";

/** Responde como o psql responderia, conforme a mutação que veio no SQL. */
function bancoFalso(
  tabelas: string[],
  tap: Partial<Record<Rodada, string[]>>,
  erros: Partial<Record<Rodada, string>> = {},
): Banco & { sqls: string[] } {
  const sqls: string[] = [];
  return {
    sqls,
    async executar(sql) {
      sqls.push(sql);
      if (sql.includes("pg_constraint")) return { saida: tabelas.join("\n"), erros: "" };
      const rodada: Rodada = sql.includes("disable row level security")
        ? "sem-rls"
        : sql.includes("drop policy")
          ? "sem-politicas"
          : "normal";
      return { saida: (tap[rodada] ?? []).join("\n"), erros: erros[rodada] ?? "" };
    },
  };
}

const arquivo: ArquivoDeTeste = { caminho: "supabase/tests/acesso.test.sql", sql: "select 1;" };

const PERMITIDO = "alinhavo: agendamentos permitido, Ana vê o dela";
const NEGADO = "alinhavo: agendamentos negado, Ana não vê o do Bruno";

describe("verificarAcesso", () => {
  it("aprova quando os testes passam e cada caso falha na mutação certa", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-rls": [`not ok 1 - ${PERMITIDO}`, `not ok 2 - ${NEGADO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const resultado = await verificarAcesso(banco, [arquivo]);

    expect(resultado.problemas).toEqual([]);
    expect(resultado.conferidas.get("agendamentos")?.map((a) => a.descricao)).toEqual([
      NEGADO,
      PERMITIDO,
    ]);
  });

  it("toda rodada fica dentro de uma transação desfeita", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });
    await verificarAcesso(banco, [arquivo]);
    const execucoes = banco.sqls.filter((sql) => !sql.includes("pg_constraint"));
    expect(execucoes.length).toBe(3);
    for (const sql of execucoes) {
      expect(sql.startsWith("begin;")).toBe(true);
      expect(sql.trimEnd().endsWith("rollback;")).toBe(true);
    }
  });

  it("acusa teste de bloqueio que passa mesmo sem RLS", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-rls": [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const { problemas, conferidas } = await verificarAcesso(banco, [arquivo]);

    expect(problemas).toHaveLength(1);
    expect(problemas[0]?.mensagem).toContain("Row Level Security de agendamentos desligada");
    expect(conferidas.get("agendamentos")?.map((a) => a.descricao)).toEqual([PERMITIDO]);
  });

  it("acusa teste do dono que passa mesmo sem políticas", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-rls": [`ok 1 - ${PERMITIDO}`, `not ok 2 - ${NEGADO}`],
      "sem-politicas": [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const { problemas } = await verificarAcesso(banco, [arquivo]);

    expect(problemas.map((p) => p.mensagem)).toEqual([
      expect.stringContaining("sem nenhuma política em agendamentos"),
    ]);
  });

  it("trata asserção que some na rodada com mutação como não confirmada", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-rls": [`ok 1 - ${PERMITIDO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const { problemas } = await verificarAcesso(banco, [arquivo]);

    expect(problemas.map((p) => p.mensagem)).toEqual([
      expect.stringContaining("Não deu para confirmar"),
    ]);
  });

  it("exige pelo menos um caso permitido e um negado por tabela", async () => {
    const banco = bancoFalso(["agendamentos|true|true", "pedidos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`, "ok 3 - alinhavo: pedidos negado, x"],
      "sem-rls": [
        `not ok 1 - ${PERMITIDO}`,
        `not ok 2 - ${NEGADO}`,
        "not ok 3 - alinhavo: pedidos negado, x",
      ],
      "sem-politicas": [
        `not ok 1 - ${PERMITIDO}`,
        `ok 2 - ${NEGADO}`,
        "ok 3 - alinhavo: pedidos negado, x",
      ],
    });

    const { problemas } = await verificarAcesso(banco, [arquivo]);

    expect(problemas).toHaveLength(1);
    expect(problemas[0]?.tabela).toBe("pedidos");
    expect(problemas[0]?.mensagem).toContain('"permitido"');
    expect(problemas[0]?.pedidoDeCorrecao).toContain('"alinhavo: pedidos negado"');
  });

  it("acusa tabela com dono e RLS desligada sem rodar mutações nela", async () => {
    const banco = bancoFalso(["agendamentos|false|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const { problemas } = await verificarAcesso(banco, [arquivo]);

    expect(problemas.map((p) => p.mensagem)).toEqual([
      expect.stringContaining("Row Level Security desligada"),
    ]);
    expect(banco.sqls.some((sql) => sql.includes("disable row level security"))).toBe(false);
  });

  it("acusa teste que falha e erro que interrompe o arquivo", async () => {
    const banco = bancoFalso(
      ["agendamentos|true|true"],
      { normal: [`ok 1 - ${PERMITIDO}`, `not ok 2 - ${NEGADO}`] },
      { normal: "psql:<stdin>:9: ERROR:  permission denied for table agendamentos" },
    );

    const { problemas } = await verificarAcesso(banco, [arquivo]);
    const mensagens = problemas.map((p) => p.mensagem);

    expect(mensagens).toContainEqual(expect.stringContaining("parou com erro: permission denied"));
    expect(mensagens).toContainEqual(`O teste "${NEGADO}" falhou.`);
  });

  it("acusa projeto sem nenhum teste", async () => {
    const { problemas } = await verificarAcesso(bancoFalso(["agendamentos|true|true"], {}), []);
    expect(problemas.map((p) => p.mensagem)).toEqual([
      "Não existe nenhum teste do banco em supabase/tests.",
    ]);
  });

  it("não aprova quando não acha tabela com dono", async () => {
    const { problemas } = await verificarAcesso(bancoFalso([], {}), [arquivo]);
    expect(problemas).toHaveLength(1);
    expect(problemas[0]?.mensagem).toContain("Não achei nenhuma tabela com dono");
  });

  it("confere tabela que o catálogo não reconhece como dona, mas os testes marcam", async () => {
    const banco = bancoFalso(["agendamentos|true|false"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-rls": [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const { tabelas, problemas } = await verificarAcesso(banco, [arquivo]);

    expect(tabelas.map((t) => t.nome)).toEqual(["agendamentos"]);
    expect(problemas.map((p) => p.mensagem)).toEqual([
      expect.stringContaining("Row Level Security de agendamentos desligada"),
    ]);
  });

  it("acusa tabela sem RLS mesmo sem dono, e não exige testes dela", async () => {
    const banco = bancoFalso(["agendamentos|true|true", "servicos|false|false"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-rls": [`not ok 1 - ${PERMITIDO}`, `not ok 2 - ${NEGADO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const { tabelas, problemas } = await verificarAcesso(banco, [arquivo]);

    expect(tabelas.map((t) => t.nome)).toEqual(["agendamentos"]);
    expect(problemas.map((p) => [p.tabela, p.mensagem])).toEqual([
      ["servicos", expect.stringContaining("Row Level Security desligada")],
    ]);
  });

  it("acusa marcação de tabela que não existe", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`, "ok 3 - alinhavo: agendamento negado, x"],
      "sem-rls": [`not ok 1 - ${PERMITIDO}`, `not ok 2 - ${NEGADO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const { problemas } = await verificarAcesso(banco, [arquivo]);

    expect(problemas.map((p) => p.mensagem)).toEqual([
      "Os testes marcam a tabela agendamento, que não existe no schema public.",
    ]);
  });
});
