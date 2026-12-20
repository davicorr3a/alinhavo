import { Moldura } from "../../../../componentes/Moldura";
import { site } from "../../../../idiomas/en";
import { SiteEn } from "../../../../idiomas/SiteEn";
import { metadadosDaPagina } from "../../../../lib/metadados";
import { Conferir } from "../../../../telas/Conferir";

export const metadata = metadadosDaPagina(site, "conferir");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="conferir">
      <SiteEn>
        <Conferir />
      </SiteEn>
    </Moldura>
  );
}
