import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Base, Idioma, Pergunta, Requisito } from "@alinhavo/motor";
import { lerModelos, lerYaml } from "./arquivos.ts";

/*
 * Uma tradução tem só os textos. Ids, condições, níveis e fontes continuam na
 * base em português, então as duas línguas sempre geram a mesma lista de regras.
 */

interface TraducaoDaPergunta {
  id: string;
  texto: string;
  ajuda?: string;
  porque: string;
  opcoes: { id: string; texto: string; exemplo?: string }[];
}

interface TraducaoDoRequisito {
  id: string;
  titulo: string;
  porque: string;
  como: string;
  pedidoDeCorrecao: string;
  /** Nomes de fontes que têm texto em português, do original para a tradução. */
  fontes?: Record<string, string>;
}

const pastaDe = (raiz: string, idioma: Idioma) => join(raiz, "traducoes", idioma);
export const arquivoDeOrigem = (raiz: string, idioma: Idioma) =>
  join(pastaDe(raiz, idioma), "origem.json");

/** Só o invólucro, sem texto nenhum para traduzir. */
const semTexto = (modelo: string) => modelo.replace(/\{\{[#/]?\w+\}\}/g, "").trim() === "";

function conferirCampos(
  dono: string,
  traducao: object,
  permitidos: string[],
  obrigatorios: string[],
): string[] {
  const valores = traducao as Record<string, unknown>;
  return [
    ...Object.keys(valores)
      .filter((campo) => !permitidos.includes(campo))
      .map((campo) => `${dono} tem o campo "${campo}", que não vai na tradução.`),
    ...obrigatorios
      .filter((campo) => valores[campo] === undefined || valores[campo] === "")
      .map((campo) => `${dono} está sem o campo "${campo}".`),
  ];
}

/** Acusa o que falta e o que sobra, comparando os ids dos dois lados. */
function conferirIds(dono: string, originais: string[], traduzidos: string[]): string[] {
  return [
    ...originais
      .filter((id) => !traduzidos.includes(id))
      .map((id) => `${dono}: falta traduzir "${id}".`),
    ...traduzidos
      .filter((id, i) => !originais.includes(id) || traduzidos.indexOf(id) !== i)
      .map((id) => `${dono}: "${id}" não existe no original ou está repetido.`),
  ];
}

/** Junta os textos da tradução com a estrutura da base em português. */
export function traduzirBase(raiz: string, original: Base, idioma: Idioma): Base {
  const pasta = pastaDe(raiz, idioma);
  const perguntas = lerYaml<TraducaoDaPergunta>(pasta, /^perguntas\.yaml$/);
  const requisitos = lerYaml<TraducaoDoRequisito>(join(pasta, "requisitos"));
  const modelos = lerModelos(join(pasta, "modelos"));
  const erros: string[] = [];

  const ids = (lista: { id: string }[]) => lista.map((item) => item.id);
  erros.push(...conferirIds("Perguntas", ids(original.perguntas), ids(perguntas)));
  erros.push(...conferirIds("Requisitos", ids(original.requisitos), ids(requisitos)));

  const traduzirPergunta = (p: Pergunta): Pergunta => {
    const t = perguntas.find((x) => x.id === p.id);
    if (!t) return p;
    const temAjuda = p.ajuda ? ["ajuda"] : [];
    erros.push(
      ...conferirCampos(
        p.id,
        t,
        ["id", "texto", "porque", "opcoes", ...temAjuda],
        ["texto", "porque", "opcoes", ...temAjuda],
      ),
      ...conferirIds(`Opções de ${p.id}`, ids(p.opcoes), ids(t.opcoes ?? [])),
    );
    return {
      ...p,
      texto: t.texto,
      ...(t.ajuda && { ajuda: t.ajuda }),
      porque: t.porque,
      opcoes: p.opcoes.map((o) => {
        const opcao = t.opcoes?.find((x) => x.id === o.id);
        if (!opcao) return o;
        const campos = ["texto", ...(o.exemplo ? ["exemplo"] : [])];
        erros.push(...conferirCampos(`${p.id}/${o.id}`, opcao, ["id", ...campos], campos));
        return {
          ...o,
          texto: opcao.texto,
          ...(opcao.exemplo && { exemplo: opcao.exemplo }),
        };
      }),
    };
  };

  const traduzirRequisito = (r: Requisito): Requisito => {
    const t = requisitos.find((x) => x.id === r.id);
    if (!t) return r;
    const campos = ["titulo", "porque", "como", "pedidoDeCorrecao"];
    erros.push(...conferirCampos(r.id, t, ["id", ...campos, "fontes"], campos));
    for (const nome of Object.keys(t.fontes ?? {})) {
      if (!r.fontes.some((f) => f.id === nome)) {
        erros.push(`${r.id} traduz a fonte "${nome}", que o original não cita.`);
      }
    }
    return {
      ...r,
      titulo: t.titulo,
      porque: t.porque,
      fontes: r.fontes.map((f) => ({ ...f, id: t.fontes?.[f.id] ?? f.id })),
      verificacao: { ...r.verificacao, como: t.como },
      pedidoDeCorrecao: t.pedidoDeCorrecao,
    };
  };

  const traduzida: Base = {
    ...original,
    idioma,
    perguntas: original.perguntas.map(traduzirPergunta),
    requisitos: original.requisitos.map(traduzirRequisito),
    modelos: Object.fromEntries(
      Object.entries(original.modelos ?? {}).map(([nome, modelo]) => {
        const traduzido = modelos[nome];
        if (traduzido === undefined && !semTexto(modelo)) {
          erros.push(`Modelos: falta traduzir "${nome}".`);
        }
        return [nome, traduzido ?? modelo];
      }),
    ),
  };
  if (erros.length > 0) {
    throw new Error(`A tradução "${idioma}" tem ${erros.length} problema(s):\n${erros.join("\n")}`);
  }
  return traduzida;
}

const resumir = (textos: unknown) =>
  createHash("sha256").update(JSON.stringify(textos)).digest("hex").slice(0, 12);

/** Um resumo dos textos em português de cada item, para saber quando a tradução ficou para trás. */
export function resumosDaOrigem(base: Base): Record<string, string> {
  return Object.fromEntries([
    ...base.perguntas.map((p) => [
      `pergunta ${p.id}`,
      resumir([p.texto, p.ajuda, p.porque, p.opcoes.map((o) => [o.id, o.texto, o.exemplo])]),
    ]),
    ...base.requisitos.map((r) => [
      r.id,
      resumir([r.titulo, r.porque, r.verificacao.como, r.pedidoDeCorrecao]),
    ]),
    ...Object.entries(base.modelos ?? {})
      .filter(([, modelo]) => !semTexto(modelo))
      .map(([nome, modelo]) => [`modelo ${nome}`, resumir(modelo)]),
  ]);
}

/** Os itens que mudaram em português depois da última revisão da tradução. */
export function traducoesAtrasadas(raiz: string, original: Base, idioma: Idioma): string[] {
  const caminho = arquivoDeOrigem(raiz, idioma);
  const revisados = existsSync(caminho)
    ? (JSON.parse(readFileSync(caminho, "utf8")) as Record<string, string>)
    : {};
  return Object.entries(resumosDaOrigem(original))
    .filter(([item, resumo]) => revisados[item] !== resumo)
    .map(([item]) => item);
}
