import type { Respostas } from "./tipos.js";

/*
 * As respostas viajam no fragmento da URL (depois do #) e no comando de init.
 * O navegador nunca manda o fragmento para o servidor, então nada do que a
 * pessoa respondeu passa por lá.
 */

interface Envelope {
  v: string;
  r: Respostas;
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

export function codificarRespostas(versao: string, respostas: Respostas): string {
  const envelope: Envelope = { v: versao, r: respostas };
  return paraBase64Url(JSON.stringify(envelope));
}

export function decodificarRespostas(codigo: string): { versao: string; respostas: Respostas } {
  let envelope: unknown;
  try {
    envelope = JSON.parse(deBase64Url(codigo));
  } catch {
    throw new Error("O código das respostas está incompleto ou foi alterado.");
  }
  if (!ehEnvelope(envelope)) {
    throw new Error("O código das respostas não tem o formato esperado.");
  }
  return { versao: envelope.v, respostas: envelope.r };
}

function ehEnvelope(valor: unknown): valor is Envelope {
  if (typeof valor !== "object" || valor === null) return false;
  const { v, r } = valor as Record<string, unknown>;
  if (typeof v !== "string" || typeof r !== "object" || r === null) return false;
  return Object.values(r).every((resposta) => typeof resposta === "string");
}
