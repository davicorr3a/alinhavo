import { codificarRespostas } from "@alinhavo/motor";
import { describe, expect, it } from "vitest";
import { site } from "../idiomas/pt";
import { ESTADO_VAZIO, type Estado, escreverEstado, lerEstado } from "../lib/estado";

const { base } = site;

describe("estado no endereço", () => {
  it("volta igual depois de escrito e lido", () => {
    const estado: Estado = {
      respostas: { publico: "clientes", contas: "sim", forma_de_entrar: "nao_sei" },
      ferramenta: "lovable",
      banco: "supabase",
      marcacoes: { "AUT-01": "conferido", "LGPD-02": "falta" },
    };
    expect(lerEstado(escreverEstado(estado, base), site)).toEqual(estado);
  });

  it("não escreve nada quando não há nada a guardar", () => {
    expect(escreverEstado(ESTADO_VAZIO, base)).toBe("");
    expect(lerEstado("", site)).toEqual(ESTADO_VAZIO);
  });

  it("recusa respostas de outra versão das perguntas", () => {
    const codigo = codificarRespostas("2000.01", { contas: "sim" });
    const estado = lerEstado(`#r=${codigo}&f=cursor`, site);
    expect(estado.respostas).toEqual({});
    expect(estado.erro).toContain("versão 2000.01");
    expect(estado.ferramenta).toBe("cursor");
  });

  it("recusa código quebrado e respostas que não existem", () => {
    expect(lerEstado("#r=@@@", site).erro).toBeDefined();
    const codigo = codificarRespostas(base.versao, { contas: "talvez" });
    const estado = lerEstado(`#r=${codigo}`, site);
    expect(estado.erro).toBeDefined();
    expect(estado.respostas).toEqual({});
  });

  it("ignora ferramenta, banco e marcações desconhecidos", () => {
    const estado = lerEstado(
      "#f=toString&b=mysql&m=AUT-01.s,XX-99.s,AUT-02.toString,AUT-03.x,LGPD-01.n",
      site,
    );
    expect(estado.ferramenta).toBeUndefined();
    expect(estado.banco).toBeUndefined();
    expect(estado.marcacoes).toEqual({ "AUT-01": "conferido", "LGPD-01": "falta" });
  });
});
