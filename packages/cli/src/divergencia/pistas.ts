import type { ArquivoDoProjeto } from "../codigo/arquivos.js";
import { colunasDasMigracoes } from "../codigo/colunas.js";
import { lerMigracoes } from "../codigo/rls.js";
import { CODIGO, COLUNAS_PESSOAIS, COLUNAS_SENSIVEIS } from "./sinais.js";

const escapar = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * O que a leitura do projeto sabe sobre requisitos que só se conferem à mão.
 * Não reprova nada: serve para quem confere saber por onde começar. Hoje cobre
 * o LGPD-01, listando as colunas com dado pessoal e apontando as que nenhum
 * arquivo de código cita. Uma coluna pode ser usada sem ser citada (por um
 * select * ou por uma função do banco), por isso isto é pista e não falha.
 */
export function pistasDeConferencia(arquivos: ArquivoDoProjeto[]): Record<string, string> {
  const vistas = new Set<string>();
  const colunas = colunasDasMigracoes(arquivos).filter((c) => {
    const nome = `${c.tabela}.${c.coluna}`;
    if (vistas.has(nome)) return false;
    vistas.add(nome);
    return COLUNAS_PESSOAIS.test(c.coluna) || COLUNAS_SENSIVEIS.test(c.coluna);
  });
  if (colunas.length === 0) return {};

  const migracoes = new Set(lerMigracoes(arquivos).map((m) => m.caminho));
  const codigo = arquivos
    .filter((a) => CODIGO.test(a.caminho) && !migracoes.has(a.caminho))
    .map((a) => a.texto)
    .join("\n");
  const semUso = colunas.filter((c) => !new RegExp(`\\b${escapar(c.coluna)}\\b`).test(codigo));

  const lista = colunas.map((c) => `${c.tabela}.${c.coluna}`).join(", ");
  const pista =
    semUso.length > 0
      ? `as migrações têm estas colunas com dado pessoal: ${lista}. Nenhum arquivo de código cita ${semUso.map((c) => `${c.tabela}.${c.coluna}`).join(", ")}, então confira se o app precisa delas.`
      : `as migrações têm estas colunas com dado pessoal: ${lista}. Todas aparecem no código; confira se cada uma é mesmo necessária.`;
  return { "LGPD-01": pista };
}
