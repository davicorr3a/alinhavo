import { type Base, CONFERIDO_POR, descreverRespostas, type Respostas } from "@alinhavo/motor";
import type { Conferencia, Situacao } from "./conferencia.js";
import { trechosDaDivergencia } from "./divergencia/index.js";
import { dataDoArquivo } from "./projeto.js";
import { type Textos, textosDaBase } from "./textos/index.js";

// Diz como o requisito é conferido hoje, e não a camada prevista para ele:
// o que a verificação automática não cobre por inteiro vai para o roteiro.
const comoEConferido = (id: string, t: Textos) => t.relatorio.como[CONFERIDO_POR[id] ?? "roteiro"];

const SITUACOES: Situacao[] = [
  "conferido",
  "conferido à mão",
  "falhou",
  "falta fazer",
  "não conferido",
  "a conferir",
];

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

/** O relatório (SEGURANCA.md ou SECURITY-REPORT.md): requisitos, situação de cada um na última verificação e respostas. */
export function gerarRelatorio(
  base: Base,
  respostas: Respostas,
  conferencia: Conferencia,
  data: Date,
): string {
  const contagem = contarSituacoes(conferencia);
  const t = textosDaBase(base);
  const textos = t.relatorio;
  const partes: string[] = [];

  partes.push(
    `# ${textos.titulo}`,
    textos.introducao,
    textos.ultimaVerificacao(t.dataPorExtenso(data), base.versao),
    [
      textos.tabelaDeSituacoes,
      "| --- | --- |",
      ...SITUACOES.map((s) => `| ${maiuscula(t.situacao[s])} | ${contagem[s]} |`),
    ].join("\n"),
    textos.legenda,
  );

  if (conferencia.divergencias.length > 0) {
    partes.push(`## ${textos.divergencias}`, textos.divergenciasIntroducao);
    for (const d of conferencia.divergencias) {
      partes.push(
        `### ${d.textoDaPergunta}`,
        textos.respostaECodigo(d.respostaAtual, d.respostaSugerida),
        trechosDaDivergencia(d, t)
          .map((trecho) => `- ${trecho.replace(/^([^,]+),/, "`$1`,")}`)
          .join("\n"),
        t.verificar.entram(
          d.requisitosNovos.length,
          d.requisitosNovos.map((r) => `${r.id} (${r.titulo})`).join(", "),
        ),
      );
    }
    if (conferencia.codigoCorrigido) {
      partes.push(textos.comoCorrigir, `    npx alinhavo init ${conferencia.codigoCorrigido}`);
    }
  }

  partes.push(
    `## ${textos.requisitos}`,
    [
      textos.tabelaDeRequisitos,
      "| --- | --- | --- | --- |",
      ...conferencia.situacoes.map(
        ({ requisito: r, situacao, data }) =>
          `| ${r.id}. ${celula(r.titulo)} | ${t.nivel[r.nivel]} | ${t.situacao[situacao]}${data ? textos.emData(t.dataCurta(dataDoArquivo(data))) : ""} | ${comoEConferido(r.id, t)} |`,
      ),
    ].join("\n"),
  );

  const { problemasNoCodigo, problemasDeAcesso } = conferencia;
  const faltaFazer = conferencia.situacoes.filter(({ situacao }) => situacao === "falta fazer");
  if (problemasNoCodigo.length > 0 || problemasDeAcesso.length > 0 || faltaFazer.length > 0) {
    partes.push(`## ${textos.falhou}`, textos.falhouIntroducao);
    const titulo = new Map(conferencia.situacoes.map(({ requisito: r }) => [r.id, r.titulo]));
    for (const id of new Set(problemasNoCodigo.map((p) => p.requisito))) {
      partes.push(`### ${id}. ${titulo.get(id) ?? ""}`);
      for (const p of problemasNoCodigo.filter((p) => p.requisito === id)) {
        partes.push(`${textos.onde(p.arquivo, p.linha)} ${p.mensagem}`, citar(p.pedidoDeCorrecao));
      }
    }
    if (problemasDeAcesso.length > 0) {
      partes.push(`### ${textos.testesDeAcesso}`);
      for (const p of problemasDeAcesso) partes.push(p.mensagem, citar(p.pedidoDeCorrecao));
    }
    for (const { requisito: r, data } of faltaFazer) {
      partes.push(
        `### ${r.id}. ${r.titulo}`,
        textos.marcadoComoFalta(data && t.dataPorExtenso(dataDoArquivo(data))),
        citar(r.pedidoDeCorrecao),
      );
    }
  }

  const pendentes = conferencia.situacoes.filter(
    ({ situacao }) => situacao === "a conferir" || situacao === "não conferido",
  );
  if (pendentes.length > 0) {
    partes.push(`## ${textos.faltaConferir}`);
    if (conferencia.acessoNaoConferido) {
      partes.push(textos.acessoNaoRodou(conferencia.acessoNaoConferido));
    }
    if (pendentes.some(({ situacao }) => situacao === "a conferir")) {
      partes.push(textos.rodeORoteiro);
    }
    for (const { requisito: r } of pendentes) {
      partes.push(`### ${r.id}. ${r.titulo}`, r.porque, t.roteiro.como(r.verificacao.como));
      const pista = conferencia.pistas[r.id];
      if (pista) partes.push(t.roteiro.pista(pista));
    }
  }

  partes.push(
    `## ${textos.respostas}`,
    descreverRespostas(base, respostas)
      .map(({ pergunta, resposta }) => `- ${pergunta} ${resposta}`)
      .join("\n"),
  );

  return `${partes.join("\n\n")}\n`;
}
