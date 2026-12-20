import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ehIdioma, IDIOMA_PADRAO } from "@alinhavo/motor";
import { carregarBase } from "./base.ts";
import { arquivoDeOrigem, resumosDaOrigem, traducoesAtrasadas } from "./traducao.ts";

// Uso: node scripts/marcar-traducao.ts en             lista o que ficou para trás
//      node scripts/marcar-traducao.ts en AC-01 ...   marca como revisado
//      node scripts/marcar-traducao.ts en --todos     marca tudo

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const [idioma, ...itens] = process.argv.slice(2);
if (!ehIdioma(idioma) || idioma === IDIOMA_PADRAO) {
  throw new Error("Diga o idioma da tradução, por exemplo: en");
}

const original = carregarBase(raiz);
const atrasadas = traducoesAtrasadas(raiz, original, idioma);

if (itens.length === 0) {
  console.log(
    atrasadas.length > 0
      ? `Para revisar em "${idioma}":\n${atrasadas.join("\n")}`
      : `A tradução "${idioma}" está em dia.`,
  );
} else {
  const atuais = resumosDaOrigem(original);
  const marcar = itens.includes("--todos") ? Object.keys(atuais) : itens;
  for (const item of marcar) {
    if (!Object.hasOwn(atuais, item)) throw new Error(`"${item}" não existe na base.`);
  }
  const caminho = arquivoDeOrigem(raiz, idioma);
  const revisados = existsSync(caminho)
    ? (JSON.parse(readFileSync(caminho, "utf8")) as Record<string, string>)
    : {};
  // Na ordem da base, e sem os itens que já saíram dela.
  const novos = Object.entries(atuais).flatMap(([item, resumo]) => {
    const valor = marcar.includes(item) ? resumo : revisados[item];
    return valor ? [[item, valor]] : [];
  });
  writeFileSync(caminho, `${JSON.stringify(Object.fromEntries(novos), null, 2)}\n`);
  console.log(`${marcar.length} item(ns) marcados como revisados em "${idioma}".`);
}
