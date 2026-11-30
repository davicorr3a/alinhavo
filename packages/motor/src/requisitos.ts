import {
  type Base,
  type Condicao,
  NAO_SEI,
  type Nivel,
  type Requisito,
  type Respostas,
} from "./tipos.js";

const ORDEM_NIVEL: Record<Nivel, number> = { critico: 0, importante: 1, basico: 2 };

// Pergunta sem resposta conta como "Não sei": na dúvida, o requisito entra.
function condicaoVale(condicao: Condicao, respostas: Respostas): boolean {
  const resposta = respostas[condicao.pergunta];
  if (resposta === undefined || resposta === NAO_SEI) return true;
  return condicao.em.includes(resposta);
}

export function requisitoSeAplica(requisito: Requisito, respostas: Respostas): boolean {
  return (requisito.quando ?? []).every((condicao) => condicaoVale(condicao, respostas));
}

export function gerarRequisitos(base: Base, respostas: Respostas): Requisito[] {
  return base.requisitos
    .filter((requisito) => requisitoSeAplica(requisito, respostas))
    .sort((a, b) => ORDEM_NIVEL[a.nivel] - ORDEM_NIVEL[b.nivel] || a.id.localeCompare(b.id));
}

export class RespostaInvalida extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "RespostaInvalida";
  }
}

/** Recusa perguntas e opções que a base não conhece, para um arquivo antigo ou editado à mão não passar calado. */
export function validarRespostas(base: Base, respostas: Respostas): void {
  for (const [idPergunta, resposta] of Object.entries(respostas)) {
    const pergunta = base.perguntas.find((p) => p.id === idPergunta);
    if (!pergunta) {
      throw new RespostaInvalida(
        `A pergunta "${idPergunta}" não existe na versão ${base.versao} das regras.`,
      );
    }
    const opcaoExiste = resposta === NAO_SEI || pergunta.opcoes.some((o) => o.id === resposta);
    if (!opcaoExiste) {
      throw new RespostaInvalida(`"${resposta}" não é uma opção da pergunta "${idPergunta}".`);
    }
  }
}
