import type { Requisito } from "@alinhavo/motor";
import { type ConferenciasManuais, dataDoArquivo } from "./projeto.js";

export interface OpcoesDoRoteiro {
  /** Os requisitos que dependem de conferência manual. */
  requisitos: Requisito[];
  marcacoes: ConferenciasManuais;
  /** O que a leitura do projeto já sabe sobre cada requisito, para ajudar a conferir. */
  pistas?: Record<string, string>;
  /** Passa também pelos que já foram conferidos. */
  tudo: boolean;
  hoje: string;
  /** Devolve a linha digitada, ou undefined quando a entrada acabou. */
  perguntar: (texto: string) => Promise<string | undefined>;
  escrever: (texto: string) => void;
  /** Chamado a cada resposta, para nada se perder se a pessoa parar no meio. */
  salvar: (marcacoes: ConferenciasManuais) => void;
}

export interface ResumoDoRoteiro {
  conferidos: number;
  falta: number;
  pulados: number;
  /** Os que ficaram para depois porque a pessoa parou antes. */
  restantes: number;
}

const NIVEL = { critico: "crítico", importante: "importante", basico: "básico" } as const;

const RESPOSTAS: Record<string, "s" | "n" | "p" | "q"> = {
  s: "s",
  sim: "s",
  n: "n",
  nao: "n",
  não: "n",
  p: "p",
  pular: "p",
  q: "q",
  sair: "q",
  parar: "q",
};

const dataCurta = (data: string) => dataDoArquivo(data).toLocaleDateString("pt-BR");

export async function percorrerRoteiro(opcoes: OpcoesDoRoteiro): Promise<ResumoDoRoteiro> {
  const { requisitos, tudo, hoje, perguntar, escrever, salvar } = opcoes;
  const marcacoes = { ...opcoes.marcacoes };
  const fila = tudo
    ? requisitos
    : requisitos.filter((r) => marcacoes[r.id]?.resultado !== "conferido");
  const resumo: ResumoDoRoteiro = { conferidos: 0, falta: 0, pulados: 0, restantes: 0 };

  if (fila.length === 0) {
    escrever(
      `Os ${requisitos.length} requisitos que dependem de conferência manual já foram conferidos. Para passar por eles de novo, rode com --tudo.`,
    );
    return resumo;
  }

  escrever(
    `${fila.length} requisito(s) para conferir à mão. Para cada um, responda s (está feito), n (falta fazer), p (pular) ou q (parar). As respostas ficam no seguranca.json.`,
  );

  for (const [i, requisito] of fila.entries()) {
    escrever(
      `\n[${i + 1}/${fila.length}] ${requisito.id}. ${requisito.titulo} (${NIVEL[requisito.nivel]})`,
    );
    escrever(`Por quê: ${requisito.porque}`);
    escrever(`Como conferir: ${requisito.verificacao.como}`);
    const pista = opcoes.pistas?.[requisito.id];
    if (pista) escrever(`Pista da verificação: ${pista}`);
    const anterior = marcacoes[requisito.id];
    if (anterior) {
      const como = anterior.resultado === "conferido" ? "conferido" : "falta fazer";
      escrever(`Da última vez, em ${dataCurta(anterior.data)}: ${como}.`);
    }

    let resposta: "s" | "n" | "p" | "q" | undefined;
    while (resposta === undefined) {
      const linha = await perguntar("Está feito? (s/n/p/q) ");
      if (linha === undefined) {
        resposta = "q";
        break;
      }
      resposta = RESPOSTAS[linha.trim().toLowerCase()];
      if (resposta === undefined) escrever("Responda s, n, p ou q.");
    }

    if (resposta === "q") {
      resumo.restantes = fila.length - i;
      break;
    }
    if (resposta === "p") {
      resumo.pulados++;
      continue;
    }
    if (resposta === "s") {
      marcacoes[requisito.id] = { resultado: "conferido", data: hoje };
      resumo.conferidos++;
    } else {
      marcacoes[requisito.id] = { resultado: "falta", data: hoje };
      resumo.falta++;
      escrever(`Pedido para colar na IA:\n   ${requisito.pedidoDeCorrecao}`);
    }
    salvar(marcacoes);
  }

  escrever(
    `\nConferidos à mão: ${resumo.conferidos}. Falta fazer: ${resumo.falta}. Pulados: ${resumo.pulados}.${resumo.restantes > 0 ? ` Ficaram para depois: ${resumo.restantes}.` : ""}`,
  );
  return resumo;
}
