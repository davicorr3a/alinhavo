import { Moldura } from "../../../../componentes/Moldura";
import { site } from "../../../../idiomas/en";
import { SiteEn } from "../../../../idiomas/SiteEn";
import { metadadosDaPagina } from "../../../../lib/metadados";
import { Entrevista } from "../../../../telas/Entrevista";

export const metadata = metadadosDaPagina(site, "entrevista");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="entrevista">
      <SiteEn>
        <Entrevista />
      </SiteEn>
    </Moldura>
  );
}
