import type { Metadata } from "next";
import { CabecalhoDaEntrevista, Rodape } from "../../componentes/Cabecalho";
import { Entrega } from "../../telas/Entrega";

export const metadata: Metadata = { title: "Entrega" };

export default function Pagina() {
  return (
    <>
      <CabecalhoDaEntrevista />
      <Entrega />
      <Rodape />
    </>
  );
}
