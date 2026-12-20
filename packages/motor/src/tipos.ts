import type { Idioma } from "./idioma.js";

export const NAO_SEI = "nao_sei";

export type Nivel = "critico" | "importante" | "basico";

export interface Opcao {
  id: string;
  texto: string;
  exemplo?: string;
}

export interface Pergunta {
  id: string;
  texto: string;
  ajuda?: string;
  porque: string;
  opcoes: Opcao[];
  /** A pergunta só aparece quando todas estas condições valem. Ver `perguntaVisivel`. */
  quando?: Condicao[];
}

export interface Fonte {
  tipo: "asvs" | "cwe" | "lgpd" | "anpd" | "plataforma";
  id: string;
  url?: string;
}

/**
 * Todas as condições precisam valer para o requisito entrar. Um requisito sem
 * condições vale para qualquer app.
 */
export interface Condicao {
  pergunta: string;
  em: string[];
}

export type Camada = "codigo" | "testes-de-acesso" | "divergencia" | "guiada";

export interface Requisito {
  id: string;
  titulo: string;
  porque: string;
  nivel: Nivel;
  fontes: Fonte[];
  quando?: Condicao[];
  verificacao: {
    camada: Camada;
    como: string;
  };
  pedidoDeCorrecao: string;
  revisadoEm: string;
}

export interface Base {
  versao: string;
  /** A língua dos textos. Sem ela, é a de origem (português). */
  idioma?: Idioma;
  perguntas: Pergunta[];
  requisitos: Requisito[];
  /** Os modelos de entrega, por nome: "corpo" e um por formato. Ver `gerarEntrega`. */
  modelos?: Record<string, string>;
}

export type Respostas = Record<string, string>;
