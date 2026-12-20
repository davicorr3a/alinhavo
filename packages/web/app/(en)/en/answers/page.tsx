import { Moldura } from "../../../../componentes/Moldura";
import { site } from "../../../../idiomas/en";
import { SiteEn } from "../../../../idiomas/SiteEn";
import { metadadosDaPagina } from "../../../../lib/metadados";
import { Resumo } from "../../../../telas/Resumo";

export const metadata = metadadosDaPagina(site, "resumo");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="resumo">
      <SiteEn>
        <Resumo />
      </SiteEn>
    </Moldura>
  );
}
