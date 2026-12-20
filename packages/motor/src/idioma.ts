import type { Nivel } from "./tipos.js";

export type Idioma = "pt" | "en";

/** A língua de origem. Vale para tudo que não diz o idioma: bases, códigos e projetos antigos. */
export const IDIOMA_PADRAO: Idioma = "pt";

export const IDIOMAS: readonly Idioma[] = ["pt", "en"];

export function ehIdioma(valor: unknown): valor is Idioma {
  return (IDIOMAS as readonly unknown[]).includes(valor);
}

/** Os textos que o próprio motor escreve. O resto vem da base. */
interface TextosDoMotor {
  titulos: Record<Nivel, string>;
  naoSei: string;
  semResposta: string;
  codigoIncompleto: string;
  codigoInvalido: string;
  perguntaDesconhecida: (pergunta: string, versao: string) => string;
  opcaoDesconhecida: (resposta: string, pergunta: string) => string;
}

export const TEXTOS: Readonly<Record<Idioma, TextosDoMotor>> = {
  pt: {
    titulos: {
      critico: "Regras críticas",
      importante: "Regras importantes",
      basico: "Regras básicas",
    },
    naoSei: "Não sei",
    semResposta: "Sem resposta",
    codigoIncompleto: "O código das respostas está incompleto ou foi alterado.",
    codigoInvalido: "O código das respostas não tem o formato esperado.",
    perguntaDesconhecida: (pergunta, versao) =>
      `A pergunta "${pergunta}" não existe na versão ${versao} das regras.`,
    opcaoDesconhecida: (resposta, pergunta) =>
      `"${resposta}" não é uma opção da pergunta "${pergunta}".`,
  },
  en: {
    titulos: {
      critico: "Critical rules",
      importante: "Important rules",
      basico: "Basic rules",
    },
    naoSei: "I'm not sure",
    semResposta: "Not answered",
    codigoIncompleto: "The answers code is incomplete or was changed.",
    codigoInvalido: "The answers code doesn't have the expected format.",
    perguntaDesconhecida: (pergunta, versao) =>
      `Question "${pergunta}" doesn't exist in version ${versao} of the rules.`,
    opcaoDesconhecida: (resposta, pergunta) =>
      `"${resposta}" isn't an option of question "${pergunta}".`,
  },
};
