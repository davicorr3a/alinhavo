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
  nome: string;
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
    nome: "chave service_role do Supabase",
    padrao: /\beyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g,
    confirmar: (token) => papelDoJwt(token) === "service_role",
  },
  { nome: "chave secreta do Supabase", padrao: /\bsb_secret_[\w-]{16,}/g },
  { nome: "chave secreta do Stripe", padrao: /\b[sr]k_live_[0-9A-Za-z]{16,}/g },
  { nome: "chave da Anthropic", padrao: /\bsk-ant-[\w-]{20,}/g },
  { nome: "chave da OpenAI", padrao: /\bsk-(?!ant-)(?:proj-|svcacct-|admin-)?[\w-]{32,}/g },
  { nome: "token do GitHub", padrao: /\b(?:gh[pousr]_[0-9A-Za-z]{36}|github_pat_\w{40,})/g },
  {
    nome: "chave privada",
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
export function procurarSegredos(arquivos: ArquivoDoProjeto[]): ProblemaDeCodigo[] {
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
          mensagem: `A variável ${variavel} começa com ${prefixo}, então o valor dela vai para o navegador, e o nome indica um segredo.`,
          pedidoDeCorrecao: `A variável ${variavel} (em ${caminho}) começa com ${prefixo}, e tudo que tem esse prefixo vai junto com o código do navegador, onde qualquer visitante consegue ler. Tire o prefixo e use essa chave só no servidor, numa Edge Function do Supabase ou numa rota de servidor, fazendo o navegador chamar essa função em vez de usar a chave. Depois gere uma chave nova no painel do serviço e apague a antiga, porque a atual pode já ter sido copiada.`,
        });
      }
    }

    for (const tipo of SEGREDOS) {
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
            mensagem: `A variável ${variavel} guarda uma ${tipo.nome} (${mascarar(segredo)}) e, pelo prefixo, vai para o navegador.`,
            pedidoDeCorrecao: `A variável ${variavel} (em ${caminho}) guarda uma ${tipo.nome}, e o prefixo faz ela ir junto com o código do navegador. Use essa chave só no servidor, numa Edge Function do Supabase ou numa rota de servidor, com uma variável sem prefixo público. No navegador, use só a chave pública (a anon ou publishable, no Supabase). Depois gere uma chave secreta nova no painel do serviço e apague a antiga, porque a atual pode já ter sido copiada.`,
          });
        } else {
          acusar(caminho, linha, {
            arquivo: caminho,
            linha,
            mensagem: `O arquivo tem uma ${tipo.nome} (${mascarar(segredo)}) e vai para o repositório.`,
            pedidoDeCorrecao: `O arquivo ${caminho} tem uma ${tipo.nome} escrita nele, e esse arquivo vai para o repositório. Tire a chave do arquivo e guarde-a numa variável de ambiente do servidor, sem prefixo público como VITE_ ou NEXT_PUBLIC_. Coloque os arquivos .env no .gitignore. Depois gere uma chave nova no painel do serviço e apague a antiga: a que foi para o repositório continua no histórico dele.`,
          });
        }
      }
    }
  }
  return problemas;
}
