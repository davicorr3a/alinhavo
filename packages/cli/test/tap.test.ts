import { describe, expect, it } from "vitest";
import { errosDoPostgres, lerMarcacao, lerTap } from "../src/acesso/tap.js";

describe("lerMarcacao", () => {
  it("lê tabela e caso", () => {
    expect(lerMarcacao("alinhavo: agendamentos negado, Ana não vê o do Bruno")).toEqual({
      tabela: "agendamentos",
      caso: "negado",
    });
  });

  it("aceita o schema public e ignora maiúsculas", () => {
    expect(lerMarcacao("Alinhavo: public.Pedidos PERMITIDO")).toEqual({
      tabela: "pedidos",
      caso: "permitido",
    });
  });

  it("guarda o nome completo de tabela de outro schema", () => {
    expect(lerMarcacao("alinhavo: storage.objects negado, Bia não baixa a foto da Ana")).toEqual({
      tabela: "storage.objects",
      caso: "negado",
    });
  });

  it("ignora descrições sem marcação ou com caso desconhecido", () => {
    expect(lerMarcacao("Ana vê o próprio agendamento")).toBeUndefined();
    expect(lerMarcacao("alinhavo: agendamentos talvez")).toBeUndefined();
  });
});

describe("lerTap", () => {
  it("separa asserções que passaram e falharam e ignora o resto", () => {
    const saida = [
      "1..3",
      "ok 1 - alinhavo: agendamentos permitido, Ana vê o dela",
      "not ok 2 - alinhavo: agendamentos negado, Ana não vê o do Bruno",
      "# Failed test 2",
      "ok 3",
      "# Looks like you failed 1 test of 3",
    ].join("\n");

    expect(lerTap(saida)).toEqual([
      {
        ok: true,
        descricao: "alinhavo: agendamentos permitido, Ana vê o dela",
        marcacao: { tabela: "agendamentos", caso: "permitido" },
      },
      {
        ok: false,
        descricao: "alinhavo: agendamentos negado, Ana não vê o do Bruno",
        marcacao: { tabela: "agendamentos", caso: "negado" },
      },
      { ok: true, descricao: "" },
    ]);
  });

  it("aceita fim de linha do Windows e diretiva TODO", () => {
    expect(lerTap("ok 1 - algo # TODO depois\r\n")).toEqual([{ ok: true, descricao: "algo" }]);
  });
});

describe("errosDoPostgres", () => {
  it("pega só as linhas de erro", () => {
    const saida = [
      "WARNING:  there is already a transaction in progress",
      'psql:<stdin>:12: ERROR:  relation "x" does not exist',
    ].join("\n");
    expect(errosDoPostgres(saida)).toEqual(['relation "x" does not exist']);
  });
});
