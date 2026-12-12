import type { Metadata } from "next";
import { Cabecalho, Rodape } from "../../componentes/Cabecalho";
import { Conferir } from "../../telas/Conferir";

export const metadata: Metadata = { title: "Verificação" };

export default function Pagina() {
  return (
    <>
      <Cabecalho />
      <Conferir />
      <Rodape />
    </>
  );
}
