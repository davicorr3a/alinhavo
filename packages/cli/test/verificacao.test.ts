import { describe, expect, it } from "vitest";
import type { Banco } from "../src/acesso/banco.js";
import { type ArquivoDeTeste, PGTAP, verificarAcesso } from "../src/acesso/verificacao.js";

type Rodada = "normal" | "sem-rls" | "sem-politicas";

/**
 * Responde como o psql responderia, conforme a mutação que veio no SQL. Nas
 * rodadas com mutação, imprime também os marcadores de mutação aplicada e de
 * repetição concluída, um por comando envolvido, a menos que `mutacaoFalha`.
 */
function bancoFalso(
  tabelas: string[],
  tap: Partial<Record<Rodada, string[]>>,
  erros: Partial<Record<Rodada, string>> = {},
  mutacaoFalha = false,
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
      const envolvidos = mutacaoFalha
        ? 0
        : (sql.match(/^savepoint alinhavo_mutacao;/gm) ?? []).length;
      const marcadores = Array.from({ length: envolvidos }, () => [
        "alinhavo-mutacao-aplicada",
        "alinhavo-repeticao-inicio",
        "ok 99 - saída da repetição, que precisa ser descartada",
        "alinhavo-repeticao-fim",
      ]).flat();
      return {
        saida: [...(tap[rodada] ?? []), ...marcadores].join("\n"),
        erros: erros[rodada] ?? "",
      };
    },
  };
}

const PERMITIDO = "alinhavo: agendamentos permitido, Ana vê o dela";
const NEGADO = "alinhavo: agendamentos negado, Ana não vê o do Bruno";

const arquivoCom = (...descricoes: string[]): ArquivoDeTeste => ({
  caminho: "supabase/tests/acesso.test.sql",
  sql: ["begin;", ...descricoes.map((d) => `select ok(true, '${d}');`), "rollback;"].join("\n"),
});

const arquivo = arquivoCom(
  PERMITIDO,
  NEGADO,
  "alinhavo: pedidos negado, x",
  "alinhavo: agendamento negado, x",
);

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

  it("liga o pgTAP antes do teste, como o supabase test db", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });
    await verificarAcesso(banco, [arquivo]);
    const execucoes = banco.sqls.filter((sql) => !sql.includes("pg_constraint"));
    for (const sql of execucoes) {
      expect(sql.indexOf(PGTAP)).toBeGreaterThan(0);
      expect(sql.indexOf(PGTAP)).toBeLessThan(sql.indexOf(arquivo.sql.split("\n")[1] as string));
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

  it("conta como reação a asserção que dá erro durante a mutação", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-rls": [`ok 1 - ${PERMITIDO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const { problemas, conferidas } = await verificarAcesso(banco, [arquivo]);

    expect(problemas).toEqual([]);
    expect(conferidas.get("agendamentos")).toHaveLength(2);
  });

  it("não aprova nada quando a mutação não chega a ser aplicada", async () => {
    const banco = bancoFalso(
      ["agendamentos|true|true"],
      { normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`] },
      { "sem-rls": "ERROR:  must be owner of table agendamentos" },
      true,
    );

    const { problemas, conferidas } = await verificarAcesso(banco, [arquivo]);

    expect(problemas.map((p) => p.mensagem)).toEqual([
      expect.stringContaining("must be owner of table agendamentos"),
      expect.stringContaining("Não consegui remover a regra de acesso"),
    ]);
    expect(conferidas.size).toBe(0);
  });

  it("aplica a mutação só no comando da asserção marcada", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-rls": [`ok 1 - ${PERMITIDO}`, `not ok 2 - ${NEGADO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    await verificarAcesso(banco, [arquivo]);

    const semRls = banco.sqls.find((sql) => sql.includes("disable row level security")) ?? "";
    const blocos = semRls.split(/^savepoint alinhavo_mutacao;$/m).slice(1);
    expect(blocos).toHaveLength(1);
    expect(blocos[0]).toContain(NEGADO);
    expect(blocos[0]).not.toContain(PERMITIDO);
    // A asserção roda com a mutação, volta ao savepoint e roda de novo sem ela.
    expect(blocos[0]?.split(`'${NEGADO}'`)).toHaveLength(3);
  });

  it("acusa asserção cuja descrição não aparece no arquivo", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`],
    });
    const montado = {
      ...arquivoCom(PERMITIDO),
      sql: `${arquivoCom(PERMITIDO).sql}\nselect ok(true, format('alinhavo: %s negado, x', 'agendamentos'));`,
    };

    const { problemas } = await verificarAcesso(banco, [montado]);

    expect(problemas.map((p) => p.mensagem)).toEqual([
      expect.stringContaining(`o comando da asserção "${NEGADO}"`),
    ]);
  });

  it("aplica o preparo no começo de toda transação", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });
    const preparo = "create table public.agendamentos (id int);";

    await verificarAcesso(banco, [arquivo], { preparo });

    expect(banco.sqls).toHaveLength(4);
    for (const sql of banco.sqls) expect(sql.startsWith(`begin;\n${preparo}`)).toBe(true);
  });

  it("para e explica quando o preparo não roda", async () => {
    const banco: Banco = {
      async executar() {
        return { saida: "", erros: 'ERROR:  relation "agendamentos" already exists' };
      },
    };

    const { problemas } = await verificarAcesso(banco, [arquivo], { preparo: "create table x();" });

    expect(problemas).toHaveLength(1);
    expect(problemas[0]?.mensagem).toContain('relation "agendamentos" already exists');
    expect(problemas[0]?.mensagem).toContain("supabase db reset");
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

  it("mostra só o primeiro erro de um arquivo que parou", async () => {
    const banco = bancoFalso(
      ["agendamentos|true|true"],
      { normal: [`ok 1 - ${PERMITIDO}`] },
      {
        normal: [
          "psql:<stdin>:9: ERROR:  WITH clause containing a data-modifying statement must be at the top level",
          "psql:<stdin>:10: ERROR:  current transaction is aborted, commands ignored until end of transaction block",
          "psql:<stdin>:11: ERROR:  current transaction is aborted, commands ignored until end of transaction block",
        ].join("\n"),
      },
    );

    const { problemas } = await verificarAcesso(banco, [arquivo]);
    const erros = problemas.filter((p) => p.mensagem.includes("parou com erro"));

    expect(erros).toHaveLength(1);
    expect(erros[0]?.mensagem).toContain("WITH clause containing");
  });

  it("num app sem dados com dono, confere só a Row Level Security", async () => {
    const semProblema = await verificarAcesso(bancoFalso(["contatos|true|false"], {}), [], {
      exigirDono: false,
    });
    expect(semProblema.problemas).toEqual([]);

    const aberta = await verificarAcesso(bancoFalso(["contatos|false|false"], {}), [], {
      exigirDono: false,
    });
    expect(aberta.problemas.map((p) => p.mensagem)).toEqual([
      expect.stringContaining("contatos está com a Row Level Security desligada"),
    ]);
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

  it("em tabela sem dono e sem política nenhuma, só o caso negado é exigido", async () => {
    const TOKEN = "alinhavo: tokens negado, ninguém lê os códigos";
    const banco = bancoFalso(["agendamentos|true|true|true", "tokens|true|false|false"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`, `ok 3 - ${TOKEN}`],
      "sem-rls": [`not ok 1 - ${PERMITIDO}`, `not ok 2 - ${NEGADO}`, `not ok 3 - ${TOKEN}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`, `ok 3 - ${TOKEN}`],
    });

    const { tabelas, problemas, conferidas } = await verificarAcesso(banco, [
      arquivoCom(PERMITIDO, NEGADO, TOKEN),
    ]);

    expect(tabelas.map((t) => t.nome)).toEqual(["agendamentos", "tokens"]);
    expect(problemas).toEqual([]);
    expect(conferidas.get("tokens")?.map((a) => a.descricao)).toEqual([TOKEN]);
  });

  it("em tabela fechada sem teste negado, pede só o negado", async () => {
    const banco = bancoFalso(["agendamentos|true|true|true", "tokens|true|false|false"], {
      normal: [`ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`, "ok 3 - alinhavo: tokens permitido, x"],
      "sem-rls": [`not ok 1 - ${PERMITIDO}`, `not ok 2 - ${NEGADO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const { problemas } = await verificarAcesso(banco, [
      arquivoCom(PERMITIDO, NEGADO, "alinhavo: tokens permitido, x"),
    ]);

    expect(problemas.map((p) => p.mensagem)).toEqual([
      'A tabela tokens não tem teste do caso "negado" (outra pessoa não consegue).',
    ]);
    expect(problemas[0]?.pedidoDeCorrecao).toContain("não tem nenhuma política de acesso");
    expect(problemas[0]?.pedidoDeCorrecao).not.toContain("permitido");
  });

  it("tabela com dono continua exigindo o caso permitido, mesmo sem política", async () => {
    const banco = bancoFalso(["agendamentos|true|true|false"], {
      normal: [`ok 1 - ${NEGADO}`],
      "sem-rls": [`not ok 1 - ${NEGADO}`],
    });

    const { problemas } = await verificarAcesso(banco, [arquivoCom(NEGADO)]);

    expect(problemas.map((p) => p.mensagem)).toEqual([
      'A tabela agendamentos não tem teste do caso "permitido" (o dono consegue usar os próprios dados).',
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

  it("acusa marcação de tabela de outro schema em vez de ignorá-la", async () => {
    const banco = bancoFalso(["agendamentos|true|true"], {
      normal: [
        `ok 1 - ${PERMITIDO}`,
        `ok 2 - ${NEGADO}`,
        "ok 3 - alinhavo: storage.objects negado, Bia não baixa a foto da Ana",
      ],
      "sem-rls": [`not ok 1 - ${PERMITIDO}`, `not ok 2 - ${NEGADO}`],
      "sem-politicas": [`not ok 1 - ${PERMITIDO}`, `ok 2 - ${NEGADO}`],
    });

    const { problemas } = await verificarAcesso(banco, [arquivo]);

    expect(problemas.map((p) => p.mensagem)).toEqual([
      "Os testes marcam a tabela storage.objects, mas a verificação só confere tabelas do schema public.",
    ]);
    expect(problemas[0]?.pedidoDeCorrecao).toContain(
      'Tire o "alinhavo: storage.objects permitido"',
    );
  });
});
