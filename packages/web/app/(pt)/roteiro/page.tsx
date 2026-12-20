import { Moldura } from "../../../componentes/Moldura";
import { site } from "../../../idiomas/pt";
import { SitePt } from "../../../idiomas/SitePt";
import { metadadosDaPagina } from "../../../lib/metadados";
import { Roteiro } from "../../../telas/Roteiro";

export const metadata = metadadosDaPagina(site, "roteiro");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="roteiro">
      <SitePt>
        <Roteiro />
      </SitePt>
    </Moldura>
  );
}
