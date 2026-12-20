import { Moldura } from "../../../../componentes/Moldura";
import { site } from "../../../../idiomas/en";
import { SiteEn } from "../../../../idiomas/SiteEn";
import { metadadosDaPagina } from "../../../../lib/metadados";
import { Ferramenta } from "../../../../telas/Ferramenta";

export const metadata = metadadosDaPagina(site, "ferramenta");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="ferramenta">
      <SiteEn>
        <Ferramenta />
      </SiteEn>
    </Moldura>
  );
}
