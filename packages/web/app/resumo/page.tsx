import type { Metadata } from "next";
import { CabecalhoDaEntrevista, Rodape } from "../../componentes/Cabecalho";
import { Resumo } from "../../telas/Resumo";

export const metadata: Metadata = { title: "Respostas" };

export default function Pagina() {
  return (
    <>
      <CabecalhoDaEntrevista />
      <Resumo />
      <Rodape />
    </>
  );
}
