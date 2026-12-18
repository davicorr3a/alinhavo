import {
  type Base,
  CONFERIDO_POR,
  descreverRespostas,
  type Nivel,
  type Respostas,
} from "@alinhavo/motor";
import type { Conferencia, Situacao } from "./conferencia.js";
import { trechosDaDivergencia } from "./divergencia/index.js";
import { dataDoArquivo } from "./projeto.js";

export const ARQUIVO_RELATORIO = "SEGURANCA.md";

const NIVEL: Record<Nivel, string> = {
  critico: "crítico",
  importante: "importante",
  basico: "básico",
};

// Diz como o requisito é conferido hoje, e não a camada prevista para ele:
// o que a verificação automática não cobre por inteiro vai para o roteiro.
const comoEConferido = (id: string) => {
  const parte = CONFERIDO_POR[id];
  if (parte === "acesso") return "testes de acesso do banco";
  if (parte === "codigo") return "checagem no código";
  return "roteiro guiado";
};

const SITUACOES: Situacao[] = [
  "conferido",
  "conferido à mão",
  "falhou",
  "falta fazer",
  "não conferido",
  "a conferir",
];

const porExtenso = (data: Date) =>
  data.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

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
  const dia = porExtenso(data);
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
    "Conferido quer dizer que a verificação automática cobre o requisito inteiro e não achou problema. Conferido à mão e falta fazer são as marcações do roteiro guiado (`npx alinhavo roteiro`), com a data em que foram feitas. Não conferido é uma verificação automática que existe, mas não pôde rodar. A conferir é o que ainda não foi conferido de nenhum jeito.",
  );

  if (conferencia.divergencias.length > 0) {
    partes.push(
      "## Respostas que o código contradiz",
      "Estas respostas da entrevista não batem com o que está no código. Enquanto elas não forem corrigidas, a lista de requisitos abaixo fica incompleta.",
    );
    for (const d of conferencia.divergencias) {
      partes.push(
        `### ${d.textoDaPergunta}`,
        `Resposta: ${d.respostaAtual} O código indica: ${d.respostaSugerida}`,
        trechosDaDivergencia(d)
          .map((t) => `- ${t.replace(/^([^,]+),/, "`$1`,")}`)
          .join("\n"),
        `Com a correção, entram ${d.requisitosNovos.length} requisito(s): ${d.requisitosNovos.map((r) => `${r.id} (${r.titulo})`).join(", ")}.`,
      );
    }
    if (conferencia.codigoCorrigido) {
      partes.push(
        'Se o código estiver certo, atualize as respostas e gere o relatório de novo. As perguntas que passam a aparecer ficam sem resposta e contam como "Não sei" até a entrevista ser refeita:',
        `    npx alinhavo init ${conferencia.codigoCorrigido}`,
      );
    }
  }

  partes.push(
    "## Requisitos",
    [
      "| Requisito | Nível | Situação | Como é conferido |",
      "| --- | --- | --- | --- |",
      ...conferencia.situacoes.map(
        ({ requisito: r, situacao, data }) =>
          `| ${r.id}. ${celula(r.titulo)} | ${NIVEL[r.nivel]} | ${situacao}${data ? ` em ${dataDoArquivo(data).toLocaleDateString("pt-BR")}` : ""} | ${comoEConferido(r.id)} |`,
      ),
    ].join("\n"),
  );

  const { problemasNoCodigo, problemasDeAcesso } = conferencia;
  const faltaFazer = conferencia.situacoes.filter(({ situacao }) => situacao === "falta fazer");
  if (problemasNoCodigo.length > 0 || problemasDeAcesso.length > 0 || faltaFazer.length > 0) {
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
    for (const { requisito: r, data } of faltaFazer) {
      partes.push(
        `### ${r.id}. ${r.titulo}`,
        `Marcado como falta fazer no roteiro guiado${data ? ` em ${porExtenso(dataDoArquivo(data))}` : ""}.`,
        citar(r.pedidoDeCorrecao),
      );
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
    if (pendentes.some(({ situacao }) => situacao === "a conferir")) {
      partes.push(
        "Para conferir à mão, rode `npx alinhavo roteiro`: ele passa pelos requisitos um por um e guarda o que você marcar.",
      );
    }
    for (const { requisito: r } of pendentes) {
      partes.push(`### ${r.id}. ${r.titulo}`, r.porque, `Como conferir: ${r.verificacao.como}`);
      const pista = conferencia.pistas[r.id];
      if (pista) partes.push(`Pista da verificação: ${pista}`);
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
