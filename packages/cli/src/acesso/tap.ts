export type Caso = "permitido" | "negado";

export interface Marcacao {
  tabela: string;
  caso: Caso;
}

export interface Assercao {
  ok: boolean;
  descricao: string;
  marcacao?: Marcacao;
}

const LINHA_TAP = /^(not )?ok \d+(?: - (.*?))?(?: # .*)?$/;
const MARCACAO =
  /^alinhavo:\s*(?:([A-Za-z_]\w*)\.)?([A-Za-z_]\w*)\s+(permitido|negado|allowed|denied)\b/i;

// Vale nas duas línguas em qualquer projeto: a IA pode misturar.
const CASOS: Record<string, Caso> = {
  permitido: "permitido",
  allowed: "permitido",
  negado: "negado",
  denied: "negado",
};

/**
 * A marcação fica na descrição da asserção, e não num comentário do SQL,
 * porque assim ela aparece na saída do pgTAP junto com o resultado. Cada
 * marcação corresponde a exatamente uma asserção.
 *
 * Tabela de outro schema (como storage.objects) fica com o nome completo, que
 * nunca coincide com uma tabela do public: assim a verificação acusa a
 * marcação em vez de ignorá-la sem avisar.
 */
export function lerMarcacao(descricao: string): Marcacao | undefined {
  const achado = MARCACAO.exec(descricao.trim());
  const caso = CASOS[achado?.[3]?.toLowerCase() ?? ""];
  if (!achado?.[2] || !caso) return undefined;
  const schema = achado[1]?.toLowerCase();
  const nome = achado[2].toLowerCase();
  return {
    tabela: schema && schema !== "public" ? `${schema}.${nome}` : nome,
    caso,
  };
}

export function lerTap(saida: string): Assercao[] {
  const assercoes: Assercao[] = [];
  for (const linha of saida.split(/\r?\n/)) {
    const achado = LINHA_TAP.exec(linha.trim());
    if (!achado) continue;
    const descricao = achado[2] ?? "";
    const marcacao = lerMarcacao(descricao);
    assercoes.push({ ok: achado[1] === undefined, descricao, ...(marcacao && { marcacao }) });
  }
  return assercoes;
}

export function errosDoPostgres(saida: string): string[] {
  return saida
    .split(/\r?\n/)
    .map((linha) => /\bERROR:\s*(.*)$/.exec(linha)?.[1]?.trim())
    .filter((erro): erro is string => Boolean(erro));
}
