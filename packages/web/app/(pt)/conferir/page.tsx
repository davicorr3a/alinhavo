import { Moldura } from "../../../componentes/Moldura";
import { site } from "../../../idiomas/pt";
import { SitePt } from "../../../idiomas/SitePt";
import { metadadosDaPagina } from "../../../lib/metadados";
import { Conferir } from "../../../telas/Conferir";

export const metadata = metadadosDaPagina(site, "conferir");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="conferir">
      <SitePt>
        <Conferir />
      </SitePt>
    </Moldura>
  );
}
