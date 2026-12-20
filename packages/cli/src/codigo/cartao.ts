import { pt, type Textos } from "../textos/index.js";
import { type ArquivoDoProjeto, linhaDe } from "./arquivos.js";
import { type ColunaDefinida, colunasDasMigracoes } from "./colunas.js";
import type { ProblemaDeCodigo } from "./problema.js";

/**
 * Nomes de coluna com número de cartão, código de segurança ou senha de
 * cartão ou de banco. Ficam de fora os que a plataforma de pagamento devolve
 * e o app pode guardar: os últimos 4 dígitos, a bandeira, a validade e o
 * token. Aceita snake_case e camelCase.
 */
export const COLUNAS_DE_CARTAO =
  /^(?:(?:credit_?)?card_?(?:number|num|no|cvv2?|cvc2?|security_?code|pin|password)|cc_?(?:number|num|cvv|cvc)|cvv2?|cvc2?|num(?:ero)?_?(?:do_?|de_?)?cartao|cartao_?(?:numero|cvv|cvc|senha)|(?:codigo_?(?:de_?)?)?seguranca_?(?:do_?)?cartao|senha_?(?:do_?)?cartao|senha_?(?:do_?|de_?)?banco|senha_?bancaria|bank_?(?:account_?)?password)$/i;

/** Tabela feita para guardar cartões, em que "numero" já é o número do cartão. */
const TABELA_DE_CARTOES =
  /^(?:credit_?cards?|payment_?cards?|cartao|cartoes|cartao_?de_?credito|cartoes_?de_?credito)$/i;
const NUMERO = /^(?:number|numero|num)$/i;

function oQueGuarda(coluna: string, t: Textos): string {
  if (/cvv|cvc|seguranca|security/i.test(coluna)) return t.cartao.guarda.codigo;
  if (/senha|password|pin/i.test(coluna)) return t.cartao.guarda.senha;
  return t.cartao.guarda.numero;
}

interface ColunaAchada extends ColunaDefinida {
  /** Onde a coluna foi definida: migração SQL ou esquema do Prisma ou do Drizzle. */
  origem: "migracao" | "esquema";
}

/** Campos dos models do schema.prisma, com o nome da tabela e da coluna no banco. */
function colunasDoPrisma(arquivos: ArquivoDoProjeto[]): ColunaDefinida[] {
  const colunas: ColunaDefinida[] = [];
  for (const arquivo of arquivos.filter((a) => a.caminho.endsWith(".prisma"))) {
    for (const modelo of arquivo.texto.matchAll(/^model\s+(\w+)\s*\{([^}]*)\}/gm)) {
      const corpo = modelo[2] ?? "";
      const tabela = /@@map\(\s*"([^"]+)"/.exec(corpo)?.[1] ?? modelo[1] ?? "";
      const inicioDoCorpo = (modelo.index ?? 0) + modelo[0].indexOf("{") + 1;
      for (const campo of corpo.matchAll(/^[ \t]*(\w+)[ \t]+\w+[^\n]*/gm)) {
        const coluna = /@map\(\s*"([^"]+)"/.exec(campo[0])?.[1] ?? campo[1] ?? "";
        colunas.push({
          tabela: `public.${tabela}`,
          coluna,
          arquivo: arquivo.caminho,
          linha: linhaDe(arquivo.texto, inicioDoCorpo + (campo.index ?? 0)),
        });
      }
    }
  }
  return colunas;
}

const TIPOS_DO_DRIZZLE =
  "text|varchar|char|integer|int|bigint|smallint|numeric|decimal|real|doublePrecision|json|jsonb|uuid|blob";

/** Colunas das tabelas do Drizzle escritas em TypeScript (pgTable, sqliteTable, mysqlTable). */
function colunasDoDrizzle(arquivos: ArquivoDoProjeto[]): ColunaDefinida[] {
  const colunas: ColunaDefinida[] = [];
  const campo = new RegExp(
    String.raw`\b(\w+)\s*:\s*(?:${TIPOS_DO_DRIZZLE})\s*\(\s*(?:["'\`](\w+)["'\`])?`,
    "g",
  );
  for (const arquivo of arquivos) {
    if (!/\.[cm]?[jt]s$/.test(arquivo.caminho)) continue;
    if (!/from\s+["']drizzle-orm\/(?:pg|sqlite|mysql)-core["']/.test(arquivo.texto)) continue;
    const tabelas = [...arquivo.texto.matchAll(/\b\w*Table\s*\(\s*["'`](\w+)["'`]/g)];
    for (const m of arquivo.texto.matchAll(campo)) {
      const tabela = tabelas.filter((t) => (t.index ?? 0) < (m.index ?? 0)).at(-1)?.[1];
      if (!tabela) continue;
      colunas.push({
        tabela: `public.${tabela}`,
        coluna: m[2] ?? m[1] ?? "",
        arquivo: arquivo.caminho,
        linha: linhaDe(arquivo.texto, m.index ?? 0),
      });
    }
  }
  return colunas;
}

const chave = (c: ColunaDefinida) => `${c.tabela}.${c.coluna}`.replace(/_/g, "").toLowerCase();

/** Colunas com dado de cartão ou senha de banco, uma vez cada, preferindo a migração. */
export function colunasDeCartao(arquivos: ArquivoDoProjeto[]): ColunaAchada[] {
  const todas: ColunaAchada[] = [
    ...colunasDasMigracoes(arquivos).map((c) => ({ ...c, origem: "migracao" as const })),
    ...[...colunasDoPrisma(arquivos), ...colunasDoDrizzle(arquivos)].map((c) => ({
      ...c,
      origem: "esquema" as const,
    })),
  ];
  const vistas = new Map<string, ColunaAchada>();
  for (const c of todas) {
    const tabela = c.tabela.split(".").at(-1) ?? "";
    const deCartao =
      COLUNAS_DE_CARTAO.test(c.coluna) || (TABELA_DE_CARTOES.test(tabela) && NUMERO.test(c.coluna));
    if (deCartao && !vistas.has(chave(c))) vistas.set(chave(c), c);
  }
  return [...vistas.values()];
}

/**
 * PAG-03, pelas definições do banco. Só reprova: o app ainda pode guardar o
 * cartão num campo JSON, no Firestore ou num arquivo, e isso a leitura das
 * migrações não vê.
 */
export function conferirDadosDeCartao(
  arquivos: ArquivoDoProjeto[],
  t: Textos = pt,
): ProblemaDeCodigo[] {
  return colunasDeCartao(arquivos).map((c) => {
    const guarda = oQueGuarda(c.coluna, t);
    const apagar =
      c.origem === "migracao"
        ? t.cartao.apagarPorMigracao(c.tabela, c.coluna)
        : t.cartao.apagarDoEsquema(c.arquivo, c.coluna);
    return {
      requisito: "PAG-03",
      arquivo: c.arquivo,
      linha: c.linha,
      mensagem: t.cartao.coluna(c.tabela, c.coluna, guarda),
      pedidoDeCorrecao: t.cartao.colunaPedido(c.tabela, c.coluna, c.arquivo, guarda, apagar),
    };
  });
}
