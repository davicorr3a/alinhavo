import { pt, type Textos } from "../textos/index.js";
import { lerArquivosDoProjeto } from "./arquivos.js";
import { conferirDadosDeCartao } from "./cartao.js";
import { conferirRegrasDoFirebase } from "./firebase.js";
import { conferirNext } from "./next.js";
import type { ProblemaDeCodigo } from "./problema.js";
import { conferirRlsNasMigracoes } from "./rls.js";
import { procurarSegredos } from "./segredos.js";

export { type ArquivoDoProjeto, lerArquivosDoProjeto } from "./arquivos.js";
export type { ProblemaDeCodigo } from "./problema.js";
export { tabelasSemRls } from "./rls.js";

/**
 * Camada 1: o que dá para conferir só lendo os arquivos, sem banco e sem
 * rodar o app.
 */
export function verificarCodigo(
  raiz: string,
  arquivos = lerArquivosDoProjeto(raiz),
  t: Textos = pt,
): ProblemaDeCodigo[] {
  return [
    ...procurarSegredos(arquivos, t),
    ...conferirRlsNasMigracoes(arquivos, t),
    ...conferirRegrasDoFirebase(arquivos, t),
    ...conferirNext(arquivos, t),
    ...conferirDadosDeCartao(arquivos, t),
  ];
}
