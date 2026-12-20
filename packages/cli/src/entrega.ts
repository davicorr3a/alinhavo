import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  arquivoDaEntrega,
  type Entrega,
  FORMATOS,
  type Formato,
  IDIOMA_PADRAO,
  IDIOMAS,
  type Idioma,
} from "@alinhavo/motor";
import { TEXTOS_DA_CLI, type Textos } from "./textos/index.js";

const PREFIXO_INICIO = "<!-- alinhavo:inicio";
const inicioDoTrecho = (t: Textos) => `${PREFIXO_INICIO}. ${t.entrega.avisoDoTrecho} -->`;
export const INICIO = inicioDoTrecho(TEXTOS_DA_CLI.pt);
export const FIM = "<!-- alinhavo:fim -->";

// AGENTS.md e CLAUDE.md costumam ter outras instruções do projeto, então as
// regras entram entre marcadores e o resto do arquivo fica intocado. Os
// arquivos do Cursor e da skill existem só para as regras.
const COMPARTILHADOS: ReadonlySet<Formato> = new Set(["agents", "claude"]);

// Frase que todo texto gerado contém, em cada língua. É por ela que se reconhece
// um arquivo do Cursor ou da skill escrito pelo Alinhavo, que pode ser
// substituído inteiro.
export const ASSINATURAS: Readonly<Record<Idioma, string>> = {
  pt: "definidas com o Alinhavo",
  en: "defined with Alinhavo",
};
export const ASSINATURA = ASSINATURAS.pt;

const assinado = (texto: string) => Object.values(ASSINATURAS).some((a) => texto.includes(a));

export type Resultado = "criado" | "acrescentado" | "atualizado";

export function gravarEntrega(
  raiz: string,
  entrega: Entrega,
  idioma: Idioma = IDIOMA_PADRAO,
): { arquivo: string; resultado: Resultado; outraLingua?: string } {
  const t = TEXTOS_DA_CLI[idioma];
  const { arquivo } = entrega;
  if (!arquivo) {
    throw new Error(t.entrega.semArquivo(FORMATOS[entrega.formato].nome));
  }
  const caminho = join(raiz, arquivo);
  const existente = existsSync(caminho) ? readFileSync(caminho, "utf8") : undefined;
  const atual = existente?.replace(/\r\n/g, "\n");
  const { texto, resultado } = COMPARTILHADOS.has(entrega.formato)
    ? entreMarcadores(atual, entrega.texto, arquivo, t)
    : inteiro(atual, entrega.texto, arquivo, t);
  mkdirSync(dirname(caminho), { recursive: true });
  // Mantém a quebra de linha que o arquivo já usava, para o diff não mudar tudo.
  writeFileSync(caminho, existente?.includes("\r\n") ? texto.replace(/\n/g, "\r\n") : texto);
  // A skill muda de pasta com a língua, e a antiga continuaria sendo lida.
  const outraLingua = IDIOMAS.map((i) => arquivoDaEntrega(entrega.formato, i)).find(
    (outro) =>
      outro !== undefined &&
      outro !== arquivo &&
      existsSync(join(raiz, outro)) &&
      assinado(readFileSync(join(raiz, outro), "utf8")),
  );
  return { arquivo, resultado, ...(outraLingua && { outraLingua }) };
}

function entreMarcadores(
  atual: string | undefined,
  regras: string,
  arquivo: string,
  t: Textos,
): { texto: string; resultado: Resultado } {
  const bloco = `${inicioDoTrecho(t)}\n\n${regras}\n${FIM}\n`;
  if (atual === undefined) return { texto: bloco, resultado: "criado" };

  const inicios = atual.split(PREFIXO_INICIO).length - 1;
  const fins = atual.split(FIM).length - 1;
  if (inicios === 0 && fins === 0) {
    const separador =
      atual === "" || atual.endsWith("\n\n") ? "" : atual.endsWith("\n") ? "\n" : "\n\n";
    return { texto: `${atual}${separador}${bloco}`, resultado: "acrescentado" };
  }

  const i = atual.indexOf(PREFIXO_INICIO);
  const f = atual.indexOf(FIM);
  if (inicios !== 1 || fins !== 1 || f < i) {
    throw new Error(t.entrega.marcadoresQuebrados(arquivo, PREFIXO_INICIO, FIM));
  }
  const depois = atual.slice(f + FIM.length).replace(/^\n/, "");
  return { texto: `${atual.slice(0, i)}${bloco}${depois}`, resultado: "atualizado" };
}

function inteiro(
  atual: string | undefined,
  regras: string,
  arquivo: string,
  t: Textos,
): { texto: string; resultado: Resultado } {
  if (atual === undefined) return { texto: regras, resultado: "criado" };
  if (!assinado(atual)) throw new Error(t.entrega.arquivoAlheio(arquivo));
  return { texto: regras, resultado: "atualizado" };
}
