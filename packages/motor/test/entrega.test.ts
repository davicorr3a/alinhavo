import { describe, expect, it } from "vitest";
import { decodificarRespostas } from "../src/codificacao.js";
import { gerarEntrega, preencherModelo } from "../src/entrega.js";
import type { Base, Requisito } from "../src/tipos.js";

describe("preencherModelo", () => {
  it("troca os valores e mantém ou tira os blocos", () => {
    const modelo = "Oi, {{nome}}.\n{{#sim}}\nfica\n{{/sim}}\n{{#nao}}\nsai\n{{/nao}}\nfim";
    expect(preencherModelo(modelo, { nome: "Ana", sim: true, nao: false })).toBe(
      "Oi, Ana.\nfica\nfim",
    );
  });

  it("recusa valor ou bloco que não existe", () => {
    expect(() => preencherModelo("{{nomi}}", { nome: "Ana" })).toThrow('"{{nomi}}"');
    expect(() => preencherModelo("{{#talvez}}x{{/talvez}}", {})).toThrow('"talvez"');
  });
});

function requisito(parcial: Partial<Requisito> & Pick<Requisito, "id">): Requisito {
  return {
    titulo: `Título ${parcial.id}`,
    porque: "",
    nivel: "importante",
    fontes: [],
    verificacao: { camada: "guiada", como: "" },
    pedidoDeCorrecao: `Pedido ${parcial.id}.`,
    revisadoEm: "2026-12-07",
    ...parcial,
  };
}

const base: Base = {
  versao: "2026.12",
  perguntas: [
    {
      id: "contas",
      texto: "Tem contas?",
      porque: "",
      opcoes: [
        { id: "sim", texto: "Sim" },
        { id: "nao", texto: "Não" },
      ],
    },
    {
      id: "senha",
      texto: "Entra com senha?",
      porque: "",
      opcoes: [
        { id: "sim", texto: "Sim" },
        { id: "nao", texto: "Não" },
      ],
      quando: [{ pergunta: "contas", em: ["sim"] }],
    },
  ],
  requisitos: [
    requisito({ id: "GER-01", nivel: "basico" }),
    requisito({
      id: "AC-01",
      nivel: "critico",
      verificacao: { camada: "testes-de-acesso", como: "" },
      quando: [{ pergunta: "contas", em: ["sim"] }],
    }),
    requisito({ id: "AUT-01", quando: [{ pergunta: "senha", em: ["sim"] }] }),
  ],
  modelos: {
    corpo:
      "{{perfil}}\n\n{{regras}}\n{{#testes_de_acesso}}\nTESTES\n{{/testes_de_acesso}}\n{{#terminal}}\nnpx alinhavo init {{codigo}}\n{{/terminal}}\n",
    lovable: "{{corpo}}",
    claude: "{{corpo}}",
  },
};

describe("gerarEntrega", () => {
  it("lista as respostas e as regras por nível, das críticas para as básicas", () => {
    const { texto, arquivo } = gerarEntrega(base, { contas: "sim", senha: "nao_sei" }, "lovable");
    expect(arquivo).toBeUndefined();
    expect(texto).toContain("- Tem contas? Sim.\n- Entra com senha? Não sei.");
    const ordem = ["## Regras críticas", "### AC-01", "## Regras importantes", "### AUT-01"];
    const posicoes = ordem.map((trecho) => texto.indexOf(trecho));
    expect(posicoes.every((p) => p >= 0)).toBe(true);
    expect(posicoes).toEqual([...posicoes].sort((a, b) => a - b));
    expect(texto).toContain("TESTES");
    expect(texto).not.toContain("npx alinhavo");
  });

  it("não cita pergunta escondida nem pede testes de acesso sem contas", () => {
    const { texto } = gerarEntrega(base, { contas: "nao", senha: "sim" }, "lovable");
    expect(texto).not.toContain("Entra com senha?");
    expect(texto).not.toContain("AUT-01");
    expect(texto).not.toContain("TESTES");
  });

  it("para ferramentas com terminal, diz o arquivo e traz o código das respostas", () => {
    const respostas = { contas: "sim", senha: "sim" };
    const { texto, arquivo } = gerarEntrega(base, respostas, "claude");
    expect(arquivo).toBe("CLAUDE.md");
    const codigo = /npx alinhavo init (\S+)/.exec(texto)?.[1] ?? "";
    expect(decodificarRespostas(codigo)).toEqual({ versao: "2026.12", respostas });
  });

  it("avisa quando a base não tem o modelo", () => {
    expect(() => gerarEntrega(base, {}, "cursor")).toThrow('"cursor"');
  });
});
