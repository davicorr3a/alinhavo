import { Moldura } from "../../../componentes/Moldura";
import { site } from "../../../idiomas/pt";
import { SitePt } from "../../../idiomas/SitePt";
import { metadadosDaPagina } from "../../../lib/metadados";
import { Entrevista } from "../../../telas/Entrevista";

export const metadata = metadadosDaPagina(site, "entrevista");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="entrevista">
      <SitePt>
        <Entrevista />
      </SitePt>
    </Moldura>
  );
}
