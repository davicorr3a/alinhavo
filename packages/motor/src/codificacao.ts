import { ehIdioma, IDIOMA_PADRAO, type Idioma, TEXTOS } from "./idioma.js";
import type { Respostas } from "./tipos.js";

/*
 * As respostas viajam no fragmento da URL (depois do #) e no comando de init.
 * O navegador nunca manda o fragmento para o servidor, então nada do que a
 * pessoa respondeu passa por lá.
 */

interface Envelope {
  v: string;
  r: Respostas;
  /** O idioma, só quando não é o português. Assim os códigos em português não mudam. */
  l?: Idioma;
}

function paraBase64Url(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let binario = "";
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function deBase64Url(codigo: string): string {
  const base64 = codigo.replaceAll("-", "+").replaceAll("_", "/");
  const binario = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return new TextDecoder().decode(Uint8Array.from(binario, (c) => c.charCodeAt(0)));
}

export function codificarRespostas(
  versao: string,
  respostas: Respostas,
  idioma: Idioma = IDIOMA_PADRAO,
): string {
  const envelope: Envelope = {
    v: versao,
    r: respostas,
    ...(idioma !== IDIOMA_PADRAO && { l: idioma }),
  };
  return paraBase64Url(JSON.stringify(envelope));
}

/**
 * O `idiomaDosErros` é a língua de quem lê a mensagem quando o código não
 * abre, caso em que não dá para saber a língua pelo próprio código.
 */
export function decodificarRespostas(
  codigo: string,
  idiomaDosErros: Idioma = IDIOMA_PADRAO,
): { versao: string; respostas: Respostas; idioma?: Idioma } {
  let envelope: unknown;
  try {
    envelope = JSON.parse(deBase64Url(codigo));
  } catch {
    throw new Error(TEXTOS[idiomaDosErros].codigoIncompleto);
  }
  if (!ehEnvelope(envelope)) {
    throw new Error(TEXTOS[idiomaDosErros].codigoInvalido);
  }
  return {
    versao: envelope.v,
    respostas: envelope.r,
    ...(ehIdioma(envelope.l) && { idioma: envelope.l }),
  };
}

function ehEnvelope(valor: unknown): valor is Envelope {
  if (typeof valor !== "object" || valor === null) return false;
  const { v, r } = valor as Record<string, unknown>;
  if (typeof v !== "string" || typeof r !== "object" || r === null) return false;
  return Object.values(r).every((resposta) => typeof resposta === "string");
}
