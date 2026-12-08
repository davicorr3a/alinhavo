import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type Entrega, FORMATOS, type Formato } from "@alinhavo/motor";

const PREFIXO_INICIO = "<!-- alinhavo:inicio";
export const INICIO = `${PREFIXO_INICIO}. Trecho gerado pelo "npx alinhavo init": o que for mudado aqui dentro se perde na próxima vez. -->`;
export const FIM = "<!-- alinhavo:fim -->";

// AGENTS.md e CLAUDE.md costumam ter outras instruções do projeto, então as
// regras entram entre marcadores e o resto do arquivo fica intocado. Os
// arquivos do Cursor e da skill existem só para as regras.
const COMPARTILHADOS: ReadonlySet<Formato> = new Set(["agents", "claude"]);

// Frase que todo texto gerado contém. É por ela que se reconhece um arquivo do
// Cursor ou da skill escrito pelo Alinhavo, que pode ser substituído inteiro.
export const ASSINATURA = "definidas com o Alinhavo";

export type Resultado = "criado" | "acrescentado" | "atualizado";

export function gravarEntrega(
  raiz: string,
  entrega: Entrega,
): { arquivo: string; resultado: Resultado } {
  const { arquivo } = entrega;
  if (!arquivo) {
    throw new Error(
      `O ${FORMATOS[entrega.formato].nome} não lê as regras de um arquivo do projeto. Copie o texto no site e cole na ferramenta.`,
    );
  }
  const caminho = join(raiz, arquivo);
  const existente = existsSync(caminho) ? readFileSync(caminho, "utf8") : undefined;
  const atual = existente?.replace(/\r\n/g, "\n");
  const { texto, resultado } = COMPARTILHADOS.has(entrega.formato)
    ? entreMarcadores(atual, entrega.texto, arquivo)
    : inteiro(atual, entrega.texto, arquivo);
  mkdirSync(dirname(caminho), { recursive: true });
  // Mantém a quebra de linha que o arquivo já usava, para o diff não mudar tudo.
  writeFileSync(caminho, existente?.includes("\r\n") ? texto.replace(/\n/g, "\r\n") : texto);
  return { arquivo, resultado };
}

function entreMarcadores(
  atual: string | undefined,
  regras: string,
  arquivo: string,
): { texto: string; resultado: Resultado } {
  const bloco = `${INICIO}\n\n${regras}\n${FIM}\n`;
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
    throw new Error(
      `Os marcadores do Alinhavo em ${arquivo} estão incompletos ou repetidos. Deixe um "${PREFIXO_INICIO}" e um "${FIM}", ou apague os dois, e rode de novo.`,
    );
  }
  const depois = atual.slice(f + FIM.length).replace(/^\n/, "");
  return { texto: `${atual.slice(0, i)}${bloco}${depois}`, resultado: "atualizado" };
}

function inteiro(
  atual: string | undefined,
  regras: string,
  arquivo: string,
): { texto: string; resultado: Resultado } {
  if (atual === undefined) return { texto: regras, resultado: "criado" };
  if (!atual.includes(ASSINATURA)) {
    throw new Error(
      `Já existe um ${arquivo} que não foi gerado pelo Alinhavo. Mude o nome dele ou apague, e rode de novo.`,
    );
  }
  return { texto: regras, resultado: "atualizado" };
}
