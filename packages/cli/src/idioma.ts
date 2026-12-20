import { decodificarRespostas, ehIdioma, IDIOMA_PADRAO, type Idioma } from "@alinhavo/motor";
import { TEXTOS_DA_CLI } from "./textos/index.js";

type Nomes = Readonly<Record<Idioma, string>>;

// Cada comando e opção atende pelos dois nomes. A ajuda mostra só os da língua
// em uso, então o que foi digitado na outra é traduzido antes de ir para o Commander.
export const COMANDOS = {
  verificar: { pt: "verificar", en: "check" },
  roteiro: { pt: "roteiro", en: "review" },
  relatorio: { pt: "relatorio", en: "report" },
} as const satisfies Record<string, Nomes>;

export const OPCOES = {
  formato: { pt: "--formato", en: "--format" },
  estrito: { pt: "--estrito", en: "--strict" },
  tudo: { pt: "--tudo", en: "--all" },
} as const satisfies Record<string, Nomes>;

const COM_VALOR = new Set<string>(["--lang", ...Object.values(OPCOES.formato)]);

/** Os índices de argumentos que não são opção nem valor de opção. */
function posicionais(args: readonly string[]): number[] {
  return args.flatMap((arg, i) =>
    arg.startsWith("-") || COM_VALOR.has(args[i - 1] ?? "") ? [] : [i],
  );
}

function idiomaPedido(args: readonly string[]): Idioma | undefined {
  const i = args.findIndex((arg) => arg === "--lang" || arg.startsWith("--lang="));
  if (i < 0) return undefined;
  const valor = args[i]?.startsWith("--lang=") ? args[i].slice("--lang=".length) : args[i + 1];
  if (!ehIdioma(valor)) {
    throw new Error(TEXTOS_DA_CLI[IDIOMA_PADRAO].comandos.idiomaDesconhecido(valor ?? ""));
  }
  return valor;
}

function idiomaDoCodigo(codigo: string | undefined): Idioma | undefined {
  try {
    return codigo ? (decodificarRespostas(codigo).idioma ?? IDIOMA_PADRAO) : undefined;
  } catch {
    // O código quebrado é acusado pelo próprio init.
    return undefined;
  }
}

function idiomaDosNomes(args: readonly string[]): Idioma | undefined {
  const comando = args[posicionais(args)[0] ?? -1];
  const emIngles =
    Object.values(COMANDOS).some((nomes) => nomes.en === comando) ||
    Object.values(OPCOES).some((nomes) => args.some((arg) => arg.split("=")[0] === nomes.en));
  return emIngles ? "en" : undefined;
}

/**
 * A língua desta execução: o `--lang`, o código da entrevista (no init), a
 * língua do projeto e, sem nada disso, o nome do comando. A língua do sistema
 * não entra: quem usa em português não pode ver a saída mudar sozinha.
 */
export function idiomaDaExecucao(
  args: readonly string[],
  idiomaDoProjeto: Idioma | undefined,
): Idioma {
  const [comando, codigo] = posicionais(args).map((i) => args[i]);
  return (
    idiomaPedido(args) ??
    (comando === "init" ? idiomaDoCodigo(codigo) : undefined) ??
    idiomaDoProjeto ??
    idiomaDosNomes(args) ??
    IDIOMA_PADRAO
  );
}

/** Troca os nomes de comando e de opção pelos da língua em uso. */
export function traduzirArgumentos(args: readonly string[], idioma: Idioma): string[] {
  const traduzir = (grupo: Record<string, Nomes>, nome: string) =>
    Object.values(grupo).find((nomes) => Object.values(nomes).includes(nome))?.[idioma] ?? nome;

  const livres = posicionais(args);
  // "help" recebe o nome do comando como argumento.
  const doComando = new Set(args[livres[0] ?? -1] === "help" ? livres.slice(0, 2) : [livres[0]]);
  return args.map((arg, i) => {
    if (doComando.has(i)) return traduzir(COMANDOS, arg);
    if (!arg.startsWith("--")) return arg;
    const [nome = arg, ...valor] = arg.split("=");
    return [traduzir(OPCOES, nome), ...valor].join("=");
  });
}
