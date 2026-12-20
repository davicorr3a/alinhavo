import { Moldura } from "../../../componentes/Moldura";
import { site } from "../../../idiomas/pt";
import { SitePt } from "../../../idiomas/SitePt";
import { metadadosDaPagina } from "../../../lib/metadados";
import { Ferramenta } from "../../../telas/Ferramenta";

export const metadata = metadadosDaPagina(site, "ferramenta");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="ferramenta">
      <SitePt>
        <Ferramenta />
      </SitePt>
    </Moldura>
  );
}
