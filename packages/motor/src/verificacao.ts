/**
 * Os requisitos que a verificação automática da CLI pode dar como conferidos,
 * e qual parte dela precisa rodar sem problema para isso. A de acesso confere
 * o dono de cada registro (AC-01), a regra aplicada no banco (AC-02) e a Row
 * Level Security em todas as tabelas (AC-03), por enquanto só em projetos
 * Supabase; a do código procura chaves secretas (SEG-01).
 *
 * As checagens do código também reprovam requisitos que não estão aqui, como
 * o AC-03 pelas migrações e o GER-01 pela versão do Next.js, mas sozinhas não
 * bastam para dizê-los conferidos: uma tabela criada pelo painel não aparece
 * nas migrações, e o Next.js não é a única dependência do app.
 *
 * Fica no motor porque o site e a CLI precisam concordar sobre o que vai para
 * o roteiro guiado. Nunca derive isto da camada do requisito.
 */
export const CONFERIDO_POR: Readonly<Record<string, "acesso" | "codigo">> = {
  "AC-01": "acesso",
  "AC-02": "acesso",
  "AC-03": "acesso",
  "SEG-01": "codigo",
};

/** Os requisitos que a verificação automática não cobre por inteiro passam pelo roteiro guiado. */
export function dependeDeConferenciaManual(id: string): boolean {
  return !Object.hasOwn(CONFERIDO_POR, id);
}
