import type { Metadata } from "next";
import { CabecalhoDaEntrevista, Rodape } from "../../componentes/Cabecalho";
import { Ferramenta } from "../../telas/Ferramenta";

export const metadata: Metadata = { title: "Ferramenta" };

export default function Pagina() {
  return (
    <>
      <CabecalhoDaEntrevista />
      <Ferramenta />
      <Rodape />
    </>
  );
}
