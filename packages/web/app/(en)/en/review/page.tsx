import { Moldura } from "../../../../componentes/Moldura";
import { site } from "../../../../idiomas/en";
import { SiteEn } from "../../../../idiomas/SiteEn";
import { metadadosDaPagina } from "../../../../lib/metadados";
import { Roteiro } from "../../../../telas/Roteiro";

export const metadata = metadadosDaPagina(site, "roteiro");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="roteiro">
      <SiteEn>
        <Roteiro />
      </SiteEn>
    </Moldura>
  );
}
