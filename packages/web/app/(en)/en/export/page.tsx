import { Moldura } from "../../../../componentes/Moldura";
import { site } from "../../../../idiomas/en";
import { SiteEn } from "../../../../idiomas/SiteEn";
import { metadadosDaPagina } from "../../../../lib/metadados";
import { Entrega } from "../../../../telas/Entrega";

export const metadata = metadadosDaPagina(site, "entrega");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="entrega">
      <SiteEn>
        <Entrega />
      </SiteEn>
    </Moldura>
  );
}
