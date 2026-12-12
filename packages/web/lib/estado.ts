import {
  type Base,
  codificarRespostas,
  decodificarRespostas,
  FORMATOS,
  type Formato,
  type Respostas,
  validarRespostas,
} from "@alinhavo/motor";

export type Banco = "supabase" | "firebase" | "nao_sei";
export type Marcacao = "conferido" | "falta";

/**
 * Tudo o que o site sabe sobre o app de quem responde. Vive só no fragmento do
 * endereço (depois do #), que o navegador nunca manda para o servidor.
 */
export interface Estado {
  respostas: Respostas;
  ferramenta?: Formato;
  banco?: Banco;
  /** As marcações do roteiro guiado, por requisito. */
  marcacoes: Record<string, Marcacao>;
  /** Por que as respostas do endereço não puderam ser lidas, quando não puderam. */
  erro?: string;
}

export const ESTADO_VAZIO: Estado = { respostas: {}, marcacoes: {} };

const BANCOS: readonly Banco[] = ["supabase", "firebase", "nao_sei"];
const MARCA: Record<string, Marcacao> = { s: "conferido", n: "falta" };

function parametros(fragmento: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const parte of fragmento.replace(/^#/, "").split("&")) {
    const igual = parte.indexOf("=");
    if (igual > 0) mapa.set(parte.slice(0, igual), parte.slice(igual + 1));
  }
  return mapa;
}

export function lerEstado(fragmento: string, base: Base): Estado {
  const p = parametros(fragmento);
  const estado: Estado = { respostas: {}, marcacoes: {} };

  const codigo = p.get("r");
  if (codigo) {
    try {
      const { versao, respostas } = decodificarRespostas(codigo);
      if (versao !== base.versao) {
        throw new Error(
          `As respostas deste link são da versão ${versao} das perguntas, e a atual é a ${base.versao}. Responda a entrevista de novo para ter as regras atualizadas.`,
        );
      }
      validarRespostas(base, respostas);
      estado.respostas = respostas;
    } catch (erro) {
      estado.erro =
        erro instanceof Error ? erro.message : "Não consegui ler as respostas deste link.";
    }
  }

  const ferramenta = p.get("f");
  if (ferramenta && Object.hasOwn(FORMATOS, ferramenta)) estado.ferramenta = ferramenta as Formato;
  const banco = p.get("b");
  if (banco && (BANCOS as readonly string[]).includes(banco)) estado.banco = banco as Banco;

  const ids = new Set(base.requisitos.map((r) => r.id));
  for (const item of (p.get("m") ?? "").split(",")) {
    const [id, marca] = item.split(".");
    if (id && ids.has(id) && marca && Object.hasOwn(MARCA, marca)) {
      estado.marcacoes[id] = MARCA[marca] as Marcacao;
    }
  }
  return estado;
}

/** O fragmento que guarda o estado, já com o "#". Vazio quando não há nada a guardar. */
export function escreverEstado(estado: Estado, base: Base): string {
  const partes: string[] = [];
  if (Object.keys(estado.respostas).length > 0) {
    partes.push(`r=${codificarRespostas(base.versao, estado.respostas)}`);
  }
  if (estado.ferramenta) partes.push(`f=${estado.ferramenta}`);
  if (estado.banco) partes.push(`b=${estado.banco}`);
  const marcas = Object.entries(estado.marcacoes)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, m]) => `${id}.${m === "conferido" ? "s" : "n"}`);
  if (marcas.length > 0) partes.push(`m=${marcas.join(",")}`);
  return partes.length > 0 ? `#${partes.join("&")}` : "";
}
