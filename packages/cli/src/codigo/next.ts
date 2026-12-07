import type { ArquivoDoProjeto } from "./arquivos.js";
import type { ProblemaDeCodigo } from "./problema.js";

type Versao = [number, number, number];

/**
 * Faixas afetadas pela CVE-2025-29927, do aviso GHSA-f82v-jwr5-mffw:
 * de cada início até, sem incluir, a primeira versão corrigida.
 */
const AFETADAS: { de: Versao; corrigida: Versao }[] = [
  { de: [12, 0, 0], corrigida: [12, 3, 5] },
  { de: [13, 0, 0], corrigida: [13, 5, 9] },
  { de: [14, 0, 0], corrigida: [14, 2, 25] },
  { de: [15, 0, 0], corrigida: [15, 2, 3] },
];

function lerVersao(texto: string): Versao | undefined {
  const partes = /^v?=?\s*(\d+)\.(\d+)\.(\d+)/.exec(texto.trim());
  return partes ? [Number(partes[1]), Number(partes[2]), Number(partes[3])] : undefined;
}

function comparar(a: Versao, b: Versao): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

export function correcaoPara(versao: Versao): Versao | undefined {
  return AFETADAS.find(
    (faixa) => comparar(versao, faixa.de) >= 0 && comparar(versao, faixa.corrigida) < 0,
  )?.corrigida;
}

/** As versões do Next.js instaladas, pelo arquivo de travamento das dependências. */
function versoesNoArquivoDeTrava(arquivo: ArquivoDoProjeto): string[] {
  if (arquivo.caminho === "package-lock.json") {
    try {
      const trava = JSON.parse(arquivo.texto);
      const versao =
        trava.packages?.["node_modules/next"]?.version ?? trava.dependencies?.next?.version;
      return typeof versao === "string" ? [versao] : [];
    } catch {
      return [];
    }
  }
  if (arquivo.caminho === "yarn.lock") {
    return [
      ...arquivo.texto.matchAll(/^"?next@[^\n]*:\r?\n\s+version:?\s+"?(\d+\.\d+\.\d+)/gm),
    ].map((achado) => achado[1] ?? "");
  }
  if (arquivo.caminho === "pnpm-lock.yaml" || arquivo.caminho === "bun.lock") {
    // pnpm: "  next@15.1.0(react@19.0.0):"; bun: "next": ["next@15.1.0", ...].
    // O caractere antes de "next@" deixa de fora @next/env e eslint-config-next.
    return [...arquivo.texto.matchAll(/(?:^|[\s"'/])next@(\d+\.\d+\.\d+)/gm)].map(
      (achado) => achado[1] ?? "",
    );
  }
  return [];
}

function versaoNoPackageJson(arquivo: ArquivoDoProjeto): string[] {
  try {
    const pacote = JSON.parse(arquivo.texto);
    const pedida = pacote.dependencies?.next ?? pacote.devDependencies?.next;
    // Só uma versão exata diz o que está instalado. Uma faixa como ^14.1.0
    // pode ter instalado uma versão já corrigida.
    return typeof pedida === "string" && /^v?=?\d+\.\d+\.\d+$/.test(pedida.trim()) ? [pedida] : [];
  } catch {
    return [];
  }
}

/** GER-01, para a falha do middleware do Next.js (CVE-2025-29927). */
export function conferirNext(arquivos: ArquivoDoProjeto[]): ProblemaDeCodigo[] {
  const travas = arquivos.filter((a) =>
    ["package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lock"].includes(a.caminho),
  );
  const pacote = arquivos.find((a) => a.caminho === "package.json");

  let origem = travas.find((a) => versoesNoArquivoDeTrava(a).length > 0);
  let versoes = origem ? versoesNoArquivoDeTrava(origem) : [];
  if (versoes.length === 0 && pacote) {
    versoes = versaoNoPackageJson(pacote);
    origem = pacote;
  }
  if (!origem) return [];

  const temMiddleware = arquivos.some((a) => /^(src\/)?middleware\.[cm]?[jt]s$/.test(a.caminho));
  const problemas: ProblemaDeCodigo[] = [];
  for (const texto of new Set(versoes)) {
    const versao = lerVersao(texto);
    const corrigida = versao && correcaoPara(versao);
    if (!versao || !corrigida) continue;
    const atual = versao.join(".");
    const alvo = corrigida.join(".");
    problemas.push({
      requisito: "GER-01",
      arquivo: origem.caminho,
      mensagem: `O projeto usa o Next.js ${atual}, afetado pela CVE-2025-29927: um cabeçalho na requisição faz o Next.js pular o middleware${temMiddleware ? ", e o projeto tem um middleware" : ""}. A correção está na ${alvo}.`,
      pedidoDeCorrecao: `O projeto usa o Next.js ${atual}, que tem a falha CVE-2025-29927: quem manda o cabeçalho x-middleware-subrequest faz o Next.js pular o middleware, e com ele qualquer checagem de login que esteja lá. Atualize o Next.js para a ${alvo} ou uma versão mais nova, rode a instalação de novo para atualizar o ${origem.caminho} e confira que o app continua funcionando. Não dependa só do middleware para proteger páginas: confira a sessão também em cada rota do servidor e nas regras do banco.`,
    });
  }
  return problemas;
}
