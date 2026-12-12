import {
  type Base,
  NAO_SEI,
  type Nivel,
  type Pergunta,
  perguntaVisivel,
  type Requisito,
  type Respostas,
} from "@alinhavo/motor";

/**
 * Durante a entrevista, uma regra pode já valer, não se aplicar ou ainda
 * depender de uma pergunta sem resposta. No fim, "pendente" vira "vale",
 * porque pergunta sem resposta conta como "Não sei" (é o que o motor faz).
 */
export type SituacaoNaEntrevista = "vale" | "nao_se_aplica" | "pendente";

export function situacaoNaEntrevista(
  base: Base,
  requisito: Requisito,
  respostas: Respostas,
): SituacaoNaEntrevista {
  let pendente = false;
  for (const condicao of requisito.quando ?? []) {
    if (!perguntaVisivel(base, condicao.pergunta, respostas)) return "nao_se_aplica";
    const valor = respostas[condicao.pergunta];
    if (valor === undefined) {
      pendente = true;
      continue;
    }
    if (valor !== NAO_SEI && !condicao.em.includes(valor)) return "nao_se_aplica";
  }
  return pendente ? "pendente" : "vale";
}

export function regrasQueJaValem(base: Base, respostas: Respostas): Requisito[] {
  return base.requisitos.filter((r) => situacaoNaEntrevista(base, r, respostas) === "vale");
}

export function perguntasVisiveis(base: Base, respostas: Respostas): Pergunta[] {
  return base.perguntas.filter((p) => perguntaVisivel(base, p.id, respostas));
}

/** A próxima pergunta depois de responder `id`: a primeira sem resposta que vem depois dela. */
export function proximaPergunta(base: Base, respostas: Respostas, id: string): string | undefined {
  const visiveis = perguntasVisiveis(base, respostas);
  const resto = visiveis.slice(visiveis.findIndex((p) => p.id === id) + 1);
  return (resto.find((p) => respostas[p.id] === undefined) ?? resto[0])?.id;
}

/** Onde a entrevista recomeça: a primeira pergunta visível sem resposta, ou o fim. */
export function ondeParou(base: Base, respostas: Respostas): string | undefined {
  return perguntasVisiveis(base, respostas).find((p) => respostas[p.id] === undefined)?.id;
}

export const NIVEIS: { id: Nivel; nome: string; singular: string; explicacao: string }[] = [
  {
    id: "critico",
    nome: "Críticas",
    singular: "Crítica",
    explicacao: "Se faltar, qualquer pessoa pode ver ou mudar dados que não são dela.",
  },
  {
    id: "importante",
    nome: "Importantes",
    singular: "Importante",
    explicacao: "Fecham caminhos comuns de ataque e cumprem a LGPD.",
  },
  {
    id: "basico",
    nome: "Básicas",
    singular: "Básica",
    explicacao:
      "Cuidados simples que evitam problemas comuns e ajudam a reagir quando algo dá errado.",
  },
];

export function contarPorNivel(requisitos: Requisito[]): Record<Nivel, number> {
  const contagem: Record<Nivel, number> = { critico: 0, importante: 0, basico: 0 };
  for (const r of requisitos) contagem[r.nivel]++;
  return contagem;
}

export function resumoDosNiveis(requisitos: Requisito[]): string {
  const c = contarPorNivel(requisitos);
  const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
  return `${plural(c.critico, "crítica", "críticas")}, ${plural(c.importante, "importante", "importantes")} e ${plural(c.basico, "básica", "básicas")}.`;
}
