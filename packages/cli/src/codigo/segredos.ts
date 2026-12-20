import { pt, type Textos } from "../textos/index.js";
import { ARQUIVO_DE_AMBIENTE, type ArquivoDoProjeto, linhaDe } from "./arquivos.js";
import type { ProblemaDeCodigo } from "./problema.js";

/**
 * Prefixos que os frameworks usam para mandar uma variável de ambiente para o
 * código do navegador. Lovable e Bolt geram apps Vite; Next.js usa o outro.
 */
const VARIAVEL_PUBLICA =
  /\b((NEXT_PUBLIC_|VITE_|REACT_APP_|EXPO_PUBLIC_)[A-Z0-9_]*?(?:SERVICE_ROLE|SECRET|PRIVATE|PASSWORD|SENHA|OPENAI|ANTHROPIC|CLAUDE|GEMINI|GROQ|MISTRAL|DEEPSEEK|RESEND|SENDGRID|TWILIO)[A-Z0-9_]*)\b/g;

const PREFIXO_PUBLICO = /^(NEXT_PUBLIC_|VITE_|REACT_APP_|EXPO_PUBLIC_)/;

interface TipoDeSegredo {
  nome: keyof Textos["segredos"]["tipo"];
  padrao: RegExp;
  confirmar?: (trecho: string) => boolean;
}

function papelDoJwt(token: string): string | undefined {
  try {
    const carga = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"));
    return typeof carga?.role === "string" ? carga.role : undefined;
  } catch {
    return undefined;
  }
}

// A chave anon e a publicável do Supabase, a apiKey do Firebase e a chave
// publicável do Stripe são feitas para ir ao navegador e ficam de fora.
const SEGREDOS: TipoDeSegredo[] = [
  {
    nome: "serviceRole",
    padrao: /\beyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g,
    confirmar: (token) => papelDoJwt(token) === "service_role",
  },
  { nome: "supabase", padrao: /\bsb_secret_[\w-]{16,}/g },
  { nome: "stripe", padrao: /\b[sr]k_live_[0-9A-Za-z]{16,}/g },
  { nome: "anthropic", padrao: /\bsk-ant-[\w-]{20,}/g },
  { nome: "openai", padrao: /\bsk-(?!ant-)(?:proj-|svcacct-|admin-)?[\w-]{32,}/g },
  { nome: "github", padrao: /\b(?:gh[pousr]_[0-9A-Za-z]{36}|github_pat_\w{40,})/g },
  {
    nome: "privada",
    padrao: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/g,
  },
];

const ARQUIVOS_DE_TRAVA = new Set(["package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock"]);
const DOCUMENTACAO = /\.(md|mdx|txt)$/i;

function mascarar(segredo: string): string {
  return segredo.startsWith("-----") ? segredo : `${segredo.slice(0, 10)}...`;
}

function nomeDoArquivo(caminho: string): string {
  return caminho.slice(caminho.lastIndexOf("/") + 1);
}

/** Em cada linha de um .env, o nome da variável e onde o valor começa. */
function variavelDaLinha(texto: string, indice: number): string | undefined {
  const inicio = texto.lastIndexOf("\n", indice - 1) + 1;
  return /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(texto.slice(inicio, indice))?.[1];
}

/**
 * SEG-01. Duas formas de uma chave secreta escapar: pelo nome (uma variável
 * com prefixo público vai para o navegador, e o nome diz que é segredo) e
 * pelo valor (uma chave com formato conhecido escrita num arquivo que vai
 * para o repositório).
 */
export function procurarSegredos(arquivos: ArquivoDoProjeto[], t: Textos = pt): ProblemaDeCodigo[] {
  const problemas: ProblemaDeCodigo[] = [];
  const linhasAcusadas = new Set<string>();
  const acusar = (
    arquivo: string,
    linha: number,
    problema: Omit<ProblemaDeCodigo, "requisito">,
  ) => {
    const chave = `${arquivo}:${linha}`;
    if (linhasAcusadas.has(chave)) return;
    linhasAcusadas.add(chave);
    problemas.push({ requisito: "SEG-01", ...problema });
  };

  for (const { caminho, noRepositorio, texto } of arquivos) {
    const nome = nomeDoArquivo(caminho);
    if (ARQUIVOS_DE_TRAVA.has(nome)) continue;
    const ambiente = ARQUIVO_DE_AMBIENTE.test(nome);

    if (ambiente || (noRepositorio && !DOCUMENTACAO.test(nome))) {
      const variaveis = new Set<string>();
      for (const achado of texto.matchAll(VARIAVEL_PUBLICA)) {
        const [, variavel = "", prefixo = ""] = achado;
        if (variaveis.has(variavel)) continue;
        variaveis.add(variavel);
        const linha = linhaDe(texto, achado.index);
        acusar(caminho, linha, {
          arquivo: caminho,
          linha,
          mensagem: t.segredos.nomeSuspeito(variavel, prefixo),
          pedidoDeCorrecao: t.segredos.nomeSuspeitoPedido(variavel, caminho, prefixo),
        });
      }
    }

    for (const tipo of SEGREDOS) {
      const nomeDoTipo = t.segredos.tipo[tipo.nome];
      for (const achado of texto.matchAll(tipo.padrao)) {
        const segredo = achado[0];
        if (tipo.confirmar && !tipo.confirmar(segredo)) continue;
        const variavel = ambiente ? variavelDaLinha(texto, achado.index) : undefined;
        const publica = variavel !== undefined && PREFIXO_PUBLICO.test(variavel);
        // Um .env ignorado pelo git é o lugar certo de uma chave secreta,
        // desde que a variável não vá para o navegador.
        if (!noRepositorio && !publica) continue;

        const linha = linhaDe(texto, achado.index);
        if (publica) {
          acusar(caminho, linha, {
            arquivo: caminho,
            linha,
            mensagem: t.segredos.publica(variavel, nomeDoTipo, mascarar(segredo)),
            pedidoDeCorrecao: t.segredos.publicaPedido(variavel, caminho, nomeDoTipo),
          });
        } else {
          acusar(caminho, linha, {
            arquivo: caminho,
            linha,
            mensagem: t.segredos.noRepositorio(nomeDoTipo, mascarar(segredo)),
            pedidoDeCorrecao: t.segredos.noRepositorioPedido(caminho, nomeDoTipo),
          });
        }
      }
    }
  }
  return problemas;
}
