import { describe, expect, it } from "vitest";
import { separarComandos } from "../src/acesso/sql.js";

const textos = (sql: string) => separarComandos(sql).map((c) => c.texto);

describe("separarComandos", () => {
  it("separa por ponto e vírgula e ignora comando vazio", () => {
    expect(textos("begin;\nselect 1;;\n rollback;")).toEqual(["begin;", "select 1;", "rollback;"]);
  });

  it("não corta dentro de aspas, $$, aspas duplas nem comentários", () => {
    const sql = [
      "select throws_ok($$ insert into t values (1); $$, 'a;b');",
      'select "co;luna" from t;',
      "-- comentário; com ponto e vírgula",
      "/* bloco; /* aninhado; */ ainda; */ select 2;",
      "do $corpo$ begin perform 1; end $corpo$;",
    ].join("\n");
    expect(textos(sql)).toHaveLength(4);
  });

  it("guarda o conteúdo dos textos entre aspas e entre $$", () => {
    const [comando] = separarComandos(
      "select is_empty($$ select 1 $$, 'alinhavo: t negado, Ana não vê o do Bruno');",
    );
    expect(comando?.literais).toEqual([" select 1 ", "alinhavo: t negado, Ana não vê o do Bruno"]);
  });

  it("desfaz aspas dobradas e escapes de E''", () => {
    const [comando] = separarComandos("select ok(true, 'd''Ávila'), ok(true, E'a\\'b');");
    expect(comando?.literais).toEqual(["d'Ávila", "a'b"]);
  });

  it("não confunde parâmetro posicional com $$", () => {
    expect(textos("prepare p as select $1; select 2;")).toEqual([
      "prepare p as select $1;",
      "select 2;",
    ]);
  });

  it("aceita o último comando sem ponto e vírgula", () => {
    expect(textos("select 1;\nselect 2")).toEqual(["select 1;", "select 2"]);
  });
});
