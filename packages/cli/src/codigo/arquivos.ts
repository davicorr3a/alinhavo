import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export interface ArquivoDoProjeto {
  /** Caminho relativo à raiz do projeto, sempre com "/". */
  caminho: string;
  /** Se o arquivo vai (ou iria) para o repositório. */
  noRepositorio: boolean;
  texto: string;
}

const PASTAS_IGNORADAS = new Set([
  ".git",
  ".next",
  ".nuxt",
  ".output",
  ".svelte-kit",
  ".turbo",
  ".vercel",
  "build",
  "coverage",
  "dist",
  "node_modules",
  "out",
]);

const TAMANHO_MAXIMO = 1024 * 1024;

export const ARQUIVO_DE_AMBIENTE = /^\.env(\..+)?$/;

function listarPeloGit(raiz: string): string[] | undefined {
  try {
    const saida = execFileSync(
      "git",
      ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
      { cwd: raiz, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 << 20 },
    );
    const caminhos = saida.split("\0").filter(Boolean);
    // Uma pasta ignorada por um repositório acima dela lista vazio. Nesse caso
    // o git não diz nada sobre o projeto e a varredura das pastas vale mais.
    return caminhos.length > 0 ? caminhos : undefined;
  } catch {
    return undefined;
  }
}

function listarPelasPastas(raiz: string, pasta = ""): string[] {
  const caminhos: string[] = [];
  for (const entrada of readdirSync(join(raiz, pasta), { withFileTypes: true })) {
    const caminho = pasta ? `${pasta}/${entrada.name}` : entrada.name;
    if (entrada.isDirectory()) {
      if (!PASTAS_IGNORADAS.has(entrada.name)) caminhos.push(...listarPelasPastas(raiz, caminho));
    } else if (entrada.isFile()) {
      caminhos.push(caminho);
    }
  }
  return caminhos;
}

/**
 * Sem git (um projeto baixado do Bolt ou do Lovable, por exemplo), o único
 * jeito de saber se um .env iria para o repositório é o .gitignore da raiz.
 * Isto entende só o que importa para arquivos da raiz: curingas e negação.
 */
function ignoradoPeloGitignore(raiz: string, nome: string): boolean {
  const gitignore = join(raiz, ".gitignore");
  if (!existsSync(gitignore)) return false;
  let ignorado = false;
  for (const bruta of readFileSync(gitignore, "utf8").split(/\r?\n/)) {
    let linha = bruta.trim();
    if (!linha || linha.startsWith("#")) continue;
    const negacao = linha.startsWith("!");
    if (negacao) linha = linha.slice(1);
    if (linha.startsWith("/")) linha = linha.slice(1);
    if (linha.includes("/")) continue;
    const padrao = new RegExp(
      `^${linha
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replaceAll("*", "[^/]*")
        .replaceAll("?", "[^/]")}$`,
    );
    if (padrao.test(nome)) ignorado = !negacao;
  }
  return ignorado;
}

function lerTexto(raiz: string, caminho: string): string | undefined {
  try {
    const completo = join(raiz, caminho);
    if (statSync(completo).size > TAMANHO_MAXIMO) return undefined;
    const texto = readFileSync(completo, "utf8");
    return texto.includes("\0") ? undefined : texto;
  } catch {
    return undefined;
  }
}

/**
 * Os arquivos de texto do projeto. Com git, são os que estão no repositório ou
 * que entrariam no próximo commit; sem git, todos fora das pastas geradas. Os
 * .env da raiz entram sempre, marcados como fora do repositório quando estão
 * ignorados, porque uma variável com prefixo público vai para o navegador
 * mesmo assim.
 */
export function lerArquivosDoProjeto(raiz: string): ArquivoDoProjeto[] {
  const peloGit = listarPeloGit(raiz);
  const caminhos = peloGit ?? listarPelasPastas(raiz);
  const vistos = new Set(caminhos);

  const arquivos: ArquivoDoProjeto[] = [];
  for (const caminho of caminhos) {
    const texto = lerTexto(raiz, caminho);
    if (texto === undefined) continue;
    const noRepositorio =
      peloGit !== undefined ||
      !ARQUIVO_DE_AMBIENTE.test(caminho) ||
      !ignoradoPeloGitignore(raiz, caminho);
    arquivos.push({ caminho, noRepositorio, texto });
  }

  for (const nome of readdirSync(raiz)) {
    if (!ARQUIVO_DE_AMBIENTE.test(nome) || vistos.has(nome)) continue;
    const texto = lerTexto(raiz, nome);
    if (texto !== undefined) arquivos.push({ caminho: nome, noRepositorio: false, texto });
  }
  return arquivos.sort((a, b) => (a.caminho < b.caminho ? -1 : a.caminho > b.caminho ? 1 : 0));
}

export function linhaDe(texto: string, indice: number): number {
  let linha = 1;
  for (let i = 0; i < indice; i++) if (texto.charCodeAt(i) === 10) linha++;
  return linha;
}
