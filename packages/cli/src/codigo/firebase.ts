import { pt, type Textos } from "../textos/index.js";
import { type ArquivoDoProjeto, linhaDe } from "./arquivos.js";
import type { ProblemaDeCodigo } from "./problema.js";

const TOKEN = /match\s+(\/\S+)\s*\{|allow\s+([a-z,\s]+?)\s*(?::\s*if\s+([^;]*?))?\s*;|\{|\}/g;

const MODO_DE_TESTE = /request\.time\s*<\s*timestamp\.date\s*\(/;

function apagarComentarios(texto: string): string {
  return texto.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (trecho) => trecho.replace(/[^\n]/g, " "));
}

/**
 * Regras do Firestore e do Storage. Acusa o que libera escrita para qualquer
 * pessoa, a leitura liberada para todos os documentos de uma vez e o modo de
 * teste. Leitura aberta de uma coleção só (a lista de serviços, por exemplo)
 * e criação aberta (um formulário público) podem ser de propósito e não são
 * acusadas aqui.
 */
function conferirArquivoDeRegras(arquivo: ArquivoDoProjeto, t: Textos): ProblemaDeCodigo[] {
  const texto = apagarComentarios(arquivo.texto);
  const problemas: ProblemaDeCodigo[] = [];
  const caminhos: (string | undefined)[] = [];

  for (const achado of texto.matchAll(TOKEN)) {
    const [token, caminho, operacoes, condicao] = achado;
    if (caminho !== undefined) {
      caminhos.push(caminho);
      continue;
    }
    if (token === "{") {
      caminhos.push(undefined);
      continue;
    }
    if (token === "}") {
      caminhos.pop();
      continue;
    }

    const ops = (operacoes ?? "").split(/[\s,]+/).filter(Boolean);
    const cond = condicao?.trim();
    const aberta = cond === undefined || cond === "true";
    const teste = cond !== undefined && MODO_DE_TESTE.test(cond);
    const tudo = caminhos.filter(Boolean).at(-1)?.includes("=**") ?? false;
    const escreve = ops.some((op) => ["write", "update", "delete"].includes(op));
    const le = ops.some((op) => ["read", "get", "list"].includes(op));

    if (!teste && !(aberta && (escreve || (le && tudo)))) continue;

    const linha = linhaDe(arquivo.texto, achado.index);
    const regra = token.replace(/\s+/g, " ").trim();
    problemas.push({
      requisito: "AC-03",
      arquivo: arquivo.caminho,
      linha,
      mensagem: teste ? t.firebase.modoDeTeste(regra) : t.firebase.aberta(regra, escreve),
      pedidoDeCorrecao: t.firebase.abertaPedido(regra, arquivo.caminho, linha, escreve || teste),
    });
  }
  return problemas;
}

/** Regras do Realtime Database, em JSON. */
function conferirRegrasDoRealtime(arquivo: ArquivoDoProjeto, t: Textos): ProblemaDeCodigo[] {
  const problemas: ProblemaDeCodigo[] = [];
  let leituraNaRaiz = false;
  try {
    const regras = JSON.parse(arquivo.texto)?.rules;
    leituraNaRaiz = regras?.[".read"] === true || regras?.[".read"] === "true";
  } catch {
    // Arquivo com comentário ou quebrado: fica só a busca pelo texto.
  }
  for (const achado of arquivo.texto.matchAll(/"\.(read|write)"\s*:\s*(?:true|"true")/g)) {
    const escrita = achado[1] === "write";
    if (!escrita && !leituraNaRaiz) continue;
    const linha = linhaDe(arquivo.texto, achado.index);
    problemas.push({
      requisito: "AC-03",
      arquivo: arquivo.caminho,
      linha,
      mensagem: t.firebase.realtime(achado[0], escrita),
      pedidoDeCorrecao: t.firebase.realtimePedido(achado[0], arquivo.caminho, linha, escrita),
    });
    leituraNaRaiz = escrita ? leituraNaRaiz : false;
  }
  return problemas;
}

/** AC-03 em projetos Firebase. */
export function conferirRegrasDoFirebase(
  arquivos: ArquivoDoProjeto[],
  t: Textos = pt,
): ProblemaDeCodigo[] {
  return arquivos.flatMap((arquivo) => {
    const nome = arquivo.caminho.slice(arquivo.caminho.lastIndexOf("/") + 1);
    if (nome === "database.rules.json") return conferirRegrasDoRealtime(arquivo, t);
    if (nome.endsWith(".rules")) return conferirArquivoDeRegras(arquivo, t);
    return [];
  });
}
