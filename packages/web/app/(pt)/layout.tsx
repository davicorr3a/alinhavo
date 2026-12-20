import type { ReactNode } from "react";
import { Documento } from "../../componentes/Documento";
import { site } from "../../idiomas/pt";
import { metadadosDoSite } from "../../lib/metadados";

export const metadata = metadadosDoSite(site);

export default function Layout({ children }: { children: ReactNode }) {
  return <Documento idioma="pt">{children}</Documento>;
}
