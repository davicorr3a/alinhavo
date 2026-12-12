import type { Metadata } from "next";
import { CabecalhoDaEntrevista, Rodape } from "../../componentes/Cabecalho";
import { Regras } from "../../telas/Regras";

export const metadata: Metadata = { title: "Regras" };

export default function Pagina() {
  return (
    <>
      <CabecalhoDaEntrevista />
      <Regras />
      <Rodape />
    </>
  );
}
