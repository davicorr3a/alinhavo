import {
  type Base,
  type Camada,
  descreverRespostas,
  type Nivel,
  type Respostas,
} from "@alinhavo/motor";
import type { Conferencia, Situacao } from "./conferencia.js";

export const ARQUIVO_RELATORIO = "SEGURANCA.md";

const NIVEL: Record<Nivel, string> = {
  critico: "crítico",
  importante: "importante",
  basico: "básico",
};

const COMO_E_CONFERIDO: Record<Camada, string> = {
  codigo: "checagem no código",
  "testes-de-acesso": "testes de acesso do banco",
  divergencia: "comparação entre o código e as respostas",
  guiada: "roteiro guiado",
};

const SITUACOES: Situacao[] = ["conferido", "falhou", "não conferido", "a conferir"];

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

const citar = (texto: string) =>
  texto
    .split("\n")
    .map((linha) => (linha ? `> ${linha}` : ">"))
    .join("\n");

// Barra vertical quebraria a tabela do Markdown.
const celula = (texto: string) => texto.replace(/\|/g, "\\|");

export function contarSituacoes(conferencia: Conferencia): Record<Situacao, number> {
  const contagem = Object.fromEntries(SITUACOES.map((s) => [s, 0])) as Record<Situacao, number>;
  for (const { situacao } of conferencia.situacoes) contagem[situacao]++;
  return contagem;
}

/** O SEGURANCA.md: requisitos, situação de cada um na última verificação e respostas. */
export function gerarRelatorio(
  base: Base,
  respostas: Respostas,
  conferencia: Conferencia,
  data: Date,
): string {
  const contagem = contarSituacoes(conferencia);
  const dia = data.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  const partes: string[] = [];

  partes.push(
    "# Segurança deste app",
    "Este arquivo lista os requisitos mínimos de segurança deste app, definidos com o Alinhavo a partir de uma entrevista sobre o negócio, e o resultado da última verificação. Ele não diz que o app está seguro: diz o que foi conferido, o que falhou e o que ainda falta conferir.",
    `Última verificação em ${dia}, com a base de regras ${base.versao}. Para atualizar, rode \`npx alinhavo relatorio\` na pasta do projeto.`,
    [
      "| Situação | Requisitos |",
      "| --- | --- |",
      ...SITUACOES.map((s) => `| ${maiuscula(s)} | ${contagem[s]} |`),
    ].join("\n"),
    "Conferido quer dizer que a verificação automática cobre o requisito inteiro e não achou problema. Não conferido é uma verificação que existe, mas não pôde rodar. A conferir é o que a verificação automática ainda não cobre e precisa ser conferido à mão.",
  );

  partes.push(
    "## Requisitos",
    [
      "| Requisito | Nível | Situação | Como é conferido |",
      "| --- | --- | --- | --- |",
      ...conferencia.situacoes.map(
        ({ requisito: r, situacao }) =>
          `| ${r.id}. ${celula(r.titulo)} | ${NIVEL[r.nivel]} | ${situacao} | ${COMO_E_CONFERIDO[r.verificacao.camada]} |`,
      ),
    ].join("\n"),
  );

  const { problemasNoCodigo, problemasDeAcesso } = conferencia;
  if (problemasNoCodigo.length > 0 || problemasDeAcesso.length > 0) {
    partes.push(
      "## O que falhou",
      "Cada problema vem com um pedido de correção, em citação, pronto para colar na ferramenta de IA.",
    );
    const titulo = new Map(conferencia.situacoes.map(({ requisito: r }) => [r.id, r.titulo]));
    for (const id of new Set(problemasNoCodigo.map((p) => p.requisito))) {
      partes.push(`### ${id}. ${titulo.get(id) ?? ""}`);
      for (const p of problemasNoCodigo.filter((p) => p.requisito === id)) {
        const onde = p.linha
          ? `No arquivo \`${p.arquivo}\`, linha ${p.linha}.`
          : `No arquivo \`${p.arquivo}\`.`;
        partes.push(`${onde} ${p.mensagem}`, citar(p.pedidoDeCorrecao));
      }
    }
    if (problemasDeAcesso.length > 0) {
      partes.push("### Testes de acesso do banco");
      for (const p of problemasDeAcesso) partes.push(p.mensagem, citar(p.pedidoDeCorrecao));
    }
  }

  const pendentes = conferencia.situacoes.filter(
    ({ situacao }) => situacao === "a conferir" || situacao === "não conferido",
  );
  if (pendentes.length > 0) {
    partes.push("## O que falta conferir");
    if (conferencia.acessoNaoConferido) {
      partes.push(`Os testes de acesso do banco não rodaram. ${conferencia.acessoNaoConferido}`);
    }
    for (const { requisito: r } of pendentes) {
      partes.push(
        `### ${r.id}. ${r.titulo}`,
        `${r.porque}\n\nComo conferir: ${r.verificacao.como}`,
      );
    }
  }

  partes.push(
    "## Respostas da entrevista",
    descreverRespostas(base, respostas)
      .map(({ pergunta, resposta }) => `- ${pergunta} ${resposta}`)
      .join("\n"),
  );

  return `${partes.join("\n\n")}\n`;
}
