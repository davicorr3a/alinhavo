import { IDIOMA_PADRAO, TEXTOS } from "./idioma.js";
import {
  type Base,
  type Condicao,
  NAO_SEI,
  type Nivel,
  type Requisito,
  type Respostas,
} from "./tipos.js";

const ORDEM_NIVEL: Record<Nivel, number> = { critico: 0, importante: 1, basico: 2 };

/**
 * Uma pergunta aparece quando a pergunta de que ela depende está visível e
 * recebeu uma das respostas esperadas, "Não sei" ou nenhuma resposta. Na
 * dúvida, a pergunta aparece.
 */
export function perguntaVisivel(base: Base, idPergunta: string, respostas: Respostas): boolean {
  const pergunta = base.perguntas.find((p) => p.id === idPergunta);
  if (!pergunta) return true;
  return (pergunta.quando ?? []).every(
    (condicao) =>
      perguntaVisivel(base, condicao.pergunta, respostas) &&
      respostaAceita(condicao, respostas[condicao.pergunta]),
  );
}

// Pergunta sem resposta conta como "Não sei": na dúvida, o requisito entra.
function respostaAceita(condicao: Condicao, resposta: string | undefined): boolean {
  if (resposta === undefined || resposta === NAO_SEI) return true;
  return condicao.em.includes(resposta);
}

// Pergunta escondida pela ramificação não se aplica ao app. Se contasse como
// "sem resposta", quem disse que não tem conta receberia os requisitos de senha.
function condicaoVale(base: Base, condicao: Condicao, respostas: Respostas): boolean {
  if (!perguntaVisivel(base, condicao.pergunta, respostas)) return false;
  return respostaAceita(condicao, respostas[condicao.pergunta]);
}

export function requisitoSeAplica(base: Base, requisito: Requisito, respostas: Respostas): boolean {
  return (requisito.quando ?? []).every((condicao) => condicaoVale(base, condicao, respostas));
}

export function gerarRequisitos(base: Base, respostas: Respostas): Requisito[] {
  return base.requisitos
    .filter((requisito) => requisitoSeAplica(base, requisito, respostas))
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
  const textos = TEXTOS[base.idioma ?? IDIOMA_PADRAO];
  for (const [idPergunta, resposta] of Object.entries(respostas)) {
    const pergunta = base.perguntas.find((p) => p.id === idPergunta);
    if (!pergunta) {
      throw new RespostaInvalida(textos.perguntaDesconhecida(idPergunta, base.versao));
    }
    const opcaoExiste = resposta === NAO_SEI || pergunta.opcoes.some((o) => o.id === resposta);
    if (!opcaoExiste) {
      throw new RespostaInvalida(textos.opcaoDesconhecida(resposta, idPergunta));
    }
  }
}
