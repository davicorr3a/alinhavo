import type { Metadata } from "next";
import { CabecalhoDaEntrevista, Rodape } from "../../componentes/Cabecalho";
import { Roteiro } from "../../telas/Roteiro";

export const metadata: Metadata = { title: "Roteiro guiado" };

export default function Pagina() {
  return (
    <>
      <CabecalhoDaEntrevista />
      <Roteiro />
      <Rodape />
    </>
  );
}
