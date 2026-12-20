import type { Requisito } from "@alinhavo/motor";
import { type ConferenciasManuais, dataDoArquivo } from "./projeto.js";
import { pt, type Textos } from "./textos/index.js";

export interface OpcoesDoRoteiro {
  /** Os requisitos que dependem de conferência manual. */
  requisitos: Requisito[];
  marcacoes: ConferenciasManuais;
  /** O que a leitura do projeto já sabe sobre cada requisito, para ajudar a conferir. */
  pistas?: Record<string, string>;
  /** Passa também pelos que já foram conferidos. */
  tudo: boolean;
  hoje: string;
  /** A língua das mensagens. Padrão: português. */
  textos?: Textos;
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

export async function percorrerRoteiro(opcoes: OpcoesDoRoteiro): Promise<ResumoDoRoteiro> {
  const { requisitos, tudo, hoje, perguntar, escrever, salvar } = opcoes;
  const t = opcoes.textos ?? pt;
  const marcacoes = { ...opcoes.marcacoes };
  const fila = tudo
    ? requisitos
    : requisitos.filter((r) => marcacoes[r.id]?.resultado !== "conferido");
  const resumo: ResumoDoRoteiro = { conferidos: 0, falta: 0, pulados: 0, restantes: 0 };

  if (fila.length === 0) {
    escrever(t.roteiro.tudoConferido(requisitos.length));
    return resumo;
  }

  escrever(t.roteiro.inicio(fila.length));

  for (const [i, requisito] of fila.entries()) {
    escrever(
      `\n[${i + 1}/${fila.length}] ${requisito.id}. ${requisito.titulo} (${t.nivel[requisito.nivel]})`,
    );
    escrever(t.roteiro.porque(requisito.porque));
    escrever(t.roteiro.como(requisito.verificacao.como));
    const pista = opcoes.pistas?.[requisito.id];
    if (pista) escrever(t.roteiro.pista(pista));
    const anterior = marcacoes[requisito.id];
    if (anterior) {
      const situacao = anterior.resultado === "conferido" ? "conferido" : "falta fazer";
      escrever(
        t.roteiro.daUltimaVez(t.dataCurta(dataDoArquivo(anterior.data)), t.situacao[situacao]),
      );
    }

    let resposta: "s" | "n" | "p" | "q" | undefined;
    while (resposta === undefined) {
      const linha = await perguntar(t.roteiro.pergunta);
      if (linha === undefined) {
        resposta = "q";
        break;
      }
      resposta = t.roteiro.respostas[linha.trim().toLowerCase()];
      if (resposta === undefined) escrever(t.roteiro.respostaInvalida);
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
      escrever(`${t.verificar.pedido}\n   ${requisito.pedidoDeCorrecao}`);
    }
    salvar(marcacoes);
  }

  escrever(
    `\n${t.roteiro.resumo(resumo.conferidos, resumo.falta, resumo.pulados, resumo.restantes)}`,
  );
  return resumo;
}
