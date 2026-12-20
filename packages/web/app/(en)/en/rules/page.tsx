import { Moldura } from "../../../../componentes/Moldura";
import { site } from "../../../../idiomas/en";
import { SiteEn } from "../../../../idiomas/SiteEn";
import { metadadosDaPagina } from "../../../../lib/metadados";
import { Regras } from "../../../../telas/Regras";

export const metadata = metadadosDaPagina(site, "regras");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="regras">
      <SiteEn>
        <Regras />
      </SiteEn>
    </Moldura>
  );
}
