import {
  type Base,
  gerarRequisitos,
  IDIOMA_PADRAO,
  NAO_SEI,
  perguntaVisivel,
  type Requisito,
  type Respostas,
  TEXTOS,
} from "@alinhavo/motor";
import type { ArquivoDoProjeto } from "../codigo/arquivos.js";
import { pt, type Textos, textosDaBase } from "../textos/index.js";
import { procurarSinais, type Sinal } from "./sinais.js";

export { colunasDasMigracoes } from "../codigo/colunas.js";

/** Uma resposta que o código contradiz, com o que muda se ela for corrigida. */
export interface Divergencia {
  pergunta: string;
  textoDaPergunta: string;
  respostaAtual: string;
  respostaSugerida: string;
  sugestao: Respostas;
  sinais: Sinal[];
  /** Os requisitos que entram com a resposta sugerida. */
  requisitosNovos: Requisito[];
}

function novos(base: Base, respostas: Respostas, sugestao: Respostas): Requisito[] {
  const atuais = new Set(gerarRequisitos(base, respostas).map((r) => r.id));
  return gerarRequisitos(base, { ...respostas, ...sugestao }).filter((r) => !atuais.has(r.id));
}

/** Junta duas sugestões. Quando divergem na mesma pergunta, fica a que traz mais requisitos. */
function juntar(base: Base, respostas: Respostas, a: Respostas, b: Respostas): Respostas {
  const junta = { ...a };
  for (const [pergunta, valor] of Object.entries(b)) {
    const atual = junta[pergunta];
    if (atual === undefined || atual === valor) {
      junta[pergunta] = valor;
      continue;
    }
    const comAtual = novos(base, respostas, { ...junta, [pergunta]: atual }).length;
    const comNovo = novos(base, respostas, { ...junta, [pergunta]: valor }).length;
    if (comNovo > comAtual) junta[pergunta] = valor;
  }
  return junta;
}

function textoDaResposta(base: Base, pergunta: string, respostas: Respostas): string {
  if (!perguntaVisivel(base, pergunta, respostas)) {
    return textosDaBase(base).divergencia.naoApareceu;
  }
  const { semResposta, naoSei } = TEXTOS[base.idioma ?? IDIOMA_PADRAO];
  const valor = respostas[pergunta];
  if (valor === undefined) return `${semResposta}.`;
  if (valor === NAO_SEI) return `${naoSei}.`;
  const opcao = base.perguntas.find((p) => p.id === pergunta)?.opcoes.find((o) => o.id === valor);
  const texto = opcao?.texto ?? valor;
  return /[.?!]$/.test(texto) ? texto : `${texto}.`;
}

/**
 * Camada 3: respostas da entrevista que o código do projeto contradiz. Só
 * conta quando corrigir a resposta traria requisitos novos, porque é aí que a
 * lista conferida fica incompleta. "Não sei" nunca diverge: ele já traz tudo.
 *
 * As perguntas seguem a ordem da entrevista e cada correção vale para as
 * seguintes. Assim, num app que diz não ter contas mas tem login e papéis, a
 * correção das contas já traz os requisitos de papéis, e a pergunta de papéis
 * não aparece de novo com os mesmos requisitos.
 */
export function procurarDivergencias(
  base: Base,
  respostas: Respostas,
  arquivos: ArquivoDoProjeto[],
): { divergencias: Divergencia[]; respostasCorrigidas: Respostas } {
  const porPergunta = new Map<string, Sinal[]>();
  for (const sinal of procurarSinais(arquivos, textosDaBase(base))) {
    const lista = porPergunta.get(sinal.pergunta) ?? [];
    lista.push(sinal);
    porPergunta.set(sinal.pergunta, lista);
  }

  const divergencias: Divergencia[] = [];
  let corrigidas = { ...respostas };
  for (const { id: pergunta, texto } of base.perguntas) {
    const sinais = porPergunta.get(pergunta);
    if (!sinais) continue;
    const sugestao = sinais.reduce<Respostas>(
      (junta, sinal) => juntar(base, corrigidas, junta, sinal.sugestao),
      {},
    );
    const requisitosNovos = novos(base, corrigidas, sugestao);
    if (requisitosNovos.length === 0) continue;
    // Mostra só os sinais que, sozinhos, já trazem requisito novo. Um sinal de
    // pagamento por plataforma não precisa aparecer se o que pesa é o cartão.
    const relevantes = sinais.filter((s) => novos(base, corrigidas, s.sugestao).length > 0);
    divergencias.push({
      pergunta,
      textoDaPergunta: texto,
      respostaAtual: textoDaResposta(base, pergunta, respostas),
      respostaSugerida: textoDaResposta(base, pergunta, { ...corrigidas, ...sugestao }),
      sugestao,
      sinais: relevantes.length > 0 ? relevantes : sinais,
      requisitosNovos,
    });
    corrigidas = { ...corrigidas, ...sugestao };
  }
  return { divergencias, respostasCorrigidas: corrigidas };
}

/** Até três trechos do código que mostram a divergência, sem repetir a mesma linha. */
export function trechosDaDivergencia(
  divergencia: Divergencia,
  t: Textos = pt,
  limite = 3,
): string[] {
  const vistos = new Set<string>();
  const trechos: string[] = [];
  for (const sinal of divergencia.sinais) {
    const onde = `${sinal.arquivo}:${sinal.linha}`;
    if (vistos.has(onde)) continue;
    vistos.add(onde);
    trechos.push(`${onde}, ${sinal.evidencia}`);
  }
  const resto = trechos.length - limite;
  return resto > 0 ? [...trechos.slice(0, limite), t.divergencia.maisTrechos(resto)] : trechos;
}
export { pistasDeConferencia } from "./pistas.js";
