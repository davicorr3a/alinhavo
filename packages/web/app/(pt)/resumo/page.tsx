import { Moldura } from "../../../componentes/Moldura";
import { site } from "../../../idiomas/pt";
import { SitePt } from "../../../idiomas/SitePt";
import { metadadosDaPagina } from "../../../lib/metadados";
import { Resumo } from "../../../telas/Resumo";

export const metadata = metadadosDaPagina(site, "resumo");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="resumo">
      <SitePt>
        <Resumo />
      </SitePt>
    </Moldura>
  );
}
