import { type ArquivoDoProjeto, linhaDe } from "./arquivos.js";
import { apagarComentariosETextos, lerMigracoes } from "./rls.js";

const IDENTIFICADOR = String.raw`(?:"[^"]+"|[A-Za-z_][\w$]*)`;
const NAO_E_COLUNA = new Set([
  "constraint",
  "primary",
  "unique",
  "foreign",
  "check",
  "exclude",
  "like",
  "partition",
]);

const sem = (identificador: string) => identificador.replace(/\s|"/g, "").toLowerCase();

export interface ColunaDefinida {
  tabela: string;
  coluna: string;
  arquivo: string;
  linha: number;
}

/**
 * Colunas definidas nas migrações, com a tabela em que aparecem. Olha só
 * dentro de create table e alter table ... add, então parâmetro de função e
 * coluna citada num índice não contam.
 */
export function colunasDasMigracoes(arquivos: ArquivoDoProjeto[]): ColunaDefinida[] {
  const colunas: ColunaDefinida[] = [];
  const comando = new RegExp(
    String.raw`^(?:create\s+(?:(?:global|local)\s+)?(?:temp\s+|temporary\s+|unlogged\s+)?table|alter\s+table)\s+(?:if\s+(?:not\s+)?exists\s+)?(?:only\s+)?(${IDENTIFICADOR}(?:\s*\.\s*${IDENTIFICADOR})?)`,
    "i",
  );
  const definicao = new RegExp(
    String.raw`(?:[(,]|\badd\s+(?:column\s+)?(?:if\s+not\s+exists\s+)?)\s*(${IDENTIFICADOR})\s+${IDENTIFICADOR}`,
    "gi",
  );
  for (const migracao of lerMigracoes(arquivos)) {
    const limpo = apagarComentariosETextos(migracao.texto);
    let inicio = 0;
    for (const trecho of limpo.split(";")) {
      const deslocamento = inicio + (trecho.length - trecho.trimStart().length);
      inicio += trecho.length + 1;
      const texto = trecho.trim();
      const tabela = comando.exec(texto);
      if (!tabela) continue;
      const nome = sem(tabela[1] ?? "");
      const resto = texto.slice(tabela[0].length);
      for (const m of resto.matchAll(definicao)) {
        const coluna = sem(m[1] ?? "");
        if (NAO_E_COLUNA.has(coluna)) continue;
        const posicao = deslocamento + tabela[0].length + m.index + m[0].indexOf(m[1] ?? "");
        colunas.push({
          tabela: nome.includes(".") ? nome : `public.${nome}`,
          coluna,
          arquivo: migracao.caminho,
          linha: linhaDe(migracao.texto, posicao),
        });
      }
    }
  }
  return colunas;
}
