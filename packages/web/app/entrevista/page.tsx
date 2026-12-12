import type { Metadata } from "next";
import { CabecalhoDaEntrevista, Rodape } from "../../componentes/Cabecalho";
import { Entrevista } from "../../telas/Entrevista";

export const metadata: Metadata = { title: "Entrevista" };

export default function Pagina() {
  return (
    <>
      <CabecalhoDaEntrevista />
      <Entrevista />
      <Rodape />
    </>
  );
}
