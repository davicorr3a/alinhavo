import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { carregarBase } from "./base.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = carregarBase(raiz);

mkdirSync(join(raiz, "dist"), { recursive: true });
writeFileSync(join(raiz, "dist", "base.json"), `${JSON.stringify(base, null, 2)}\n`);

console.log(
  `Base ${base.versao}: ${base.perguntas.length} perguntas e ${base.requisitos.length} requisitos.`,
);
