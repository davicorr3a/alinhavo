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
const MARCACAO = /^alinhavo:\s*(?:public\.)?([A-Za-z_]\w*)\s+(permitido|negado)\b/i;

/**
 * A marcação fica na descrição da asserção, e não num comentário do SQL,
 * porque assim ela aparece na saída do pgTAP junto com o resultado. Cada
 * marcação corresponde a exatamente uma asserção.
 */
export function lerMarcacao(descricao: string): Marcacao | undefined {
  const achado = MARCACAO.exec(descricao.trim());
  if (!achado?.[1] || !achado[2]) return undefined;
  return { tabela: achado[1].toLowerCase(), caso: achado[2].toLowerCase() as Caso };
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
