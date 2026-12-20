import { gerarRequisitos, NAO_SEI, type Respostas } from "@alinhavo/motor";
import { describe, expect, it } from "vitest";
import { site } from "../idiomas/pt";
import {
  ondeParou,
  perguntasVisiveis,
  proximaPergunta,
  regrasQueJaValem,
  situacaoNaEntrevista,
} from "../lib/painel";

const { base } = site;

const ids = (lista: { id: string }[]) => lista.map((x) => x.id).sort();

/** Respostas parciais sorteadas, com "Não sei" e perguntas puladas. */
function sortear(semente: number): Respostas {
  let s = semente;
  const proximo = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  const respostas: Respostas = {};
  for (const p of base.perguntas) {
    const opcoes = [...p.opcoes.map((o) => o.id), NAO_SEI, undefined];
    const valor = opcoes[Math.floor(proximo() * opcoes.length)];
    if (valor !== undefined) respostas[p.id] = valor;
  }
  return respostas;
}

describe("painel da entrevista", () => {
  it("o que vale ou ainda depende de resposta é o que o motor gera", () => {
    for (let semente = 1; semente <= 300; semente++) {
      const respostas = sortear(semente);
      const possiveis = base.requisitos.filter(
        (r) => situacaoNaEntrevista(base, r, respostas) !== "nao_se_aplica",
      );
      expect(ids(possiveis)).toEqual(ids(gerarRequisitos(base, respostas)));
    }
  });

  it("com todas as perguntas visíveis respondidas, nada fica pendente", () => {
    for (let semente = 1; semente <= 300; semente++) {
      const respostas = sortear(semente);
      for (const p of perguntasVisiveis(base, respostas)) respostas[p.id] ??= NAO_SEI;
      expect(ids(regrasQueJaValem(base, respostas))).toEqual(ids(gerarRequisitos(base, respostas)));
      expect(ondeParou(base, respostas)).toBeUndefined();
    }
  });

  it("esconde as perguntas de conta quando o app não tem contas", () => {
    const visiveis = perguntasVisiveis(base, { contas: "nao" }).map((p) => p.id);
    expect(visiveis).not.toContain("forma_de_entrar");
    expect(perguntasVisiveis(base, { contas: NAO_SEI }).map((p) => p.id)).toContain(
      "forma_de_entrar",
    );
  });

  it("segue para a próxima pergunta sem resposta e recomeça de onde parou", () => {
    expect(ondeParou(base, {})).toBe("publico");
    expect(proximaPergunta(base, { publico: "clientes" }, "publico")).toBe("contas");
    expect(proximaPergunta(base, { publico: "clientes", contas: "nao" }, "contas")).toBe(
      "dados_pessoais",
    );
    expect(ondeParou(base, { publico: "clientes", contas: "nao" })).toBe("dados_pessoais");
  });
});
