import { execSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// O motor e a base não estão no npm. Em vez de publicar três pacotes, a CLI
// leva uma cópia dos dois dentro do dist e os imports passam a apontar para ela.

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(raiz, "dist");
const motor = join(raiz, "..", "motor", "dist");
const regras = join(raiz, "..", "regras");

rmSync(dist, { recursive: true, force: true });
execSync("tsc -p tsconfig.build.json", { cwd: raiz, stdio: "inherit" });

mkdirSync(join(dist, "motor"));
for (const arquivo of readdirSync(motor)) {
  if (!arquivo.endsWith(".js")) continue;
  // Os mapas de código do motor não vão junto, então a referência a eles sai.
  const codigo = readFileSync(join(motor, arquivo), "utf8").replace(
    /\n\/\/# sourceMappingURL=.*\n?$/,
    "\n",
  );
  writeFileSync(join(dist, "motor", arquivo), codigo);
}

mkdirSync(join(dist, "regras"));
const BASES = ["base.json", "base.en.json"];
for (const nome of BASES) {
  copyFileSync(join(regras, "dist", nome), join(dist, "regras", nome));
}
copyFileSync(join(regras, "LICENSE"), join(dist, "regras", "LICENSE"));

function arquivosJs(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = join(pasta, item.name);
    if (item.isDirectory()) return arquivosJs(caminho);
    return item.name.endsWith(".js") ? [caminho] : [];
  });
}

function caminhoRelativo(de: string, para: string): string {
  const caminho = relative(dirname(de), para).replaceAll("\\", "/");
  return caminho.startsWith(".") ? caminho : `./${caminho}`;
}

for (const arquivo of arquivosJs(dist)) {
  const original = readFileSync(arquivo, "utf8");
  const trocado = BASES.reduce(
    (codigo, nome) =>
      codigo.replaceAll(
        `"@alinhavo/regras/${nome}"`,
        `"${caminhoRelativo(arquivo, join(dist, "regras", nome))}"`,
      ),
    original.replaceAll(
      '"@alinhavo/motor"',
      `"${caminhoRelativo(arquivo, join(dist, "motor", "index.js"))}"`,
    ),
  );
  if (trocado.includes("@alinhavo/")) {
    throw new Error(`${relative(raiz, arquivo)} ainda importa um pacote @alinhavo.`);
  }
  if (trocado !== original) writeFileSync(arquivo, trocado);
}
