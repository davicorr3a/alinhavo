import { Moldura } from "../../../componentes/Moldura";
import { site } from "../../../idiomas/pt";
import { SitePt } from "../../../idiomas/SitePt";
import { metadadosDaPagina } from "../../../lib/metadados";
import { Entrega } from "../../../telas/Entrega";

export const metadata = metadadosDaPagina(site, "entrega");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="entrega">
      <SitePt>
        <Entrega />
      </SitePt>
    </Moldura>
  );
}
