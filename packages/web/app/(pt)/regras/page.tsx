import { Moldura } from "../../../componentes/Moldura";
import { site } from "../../../idiomas/pt";
import { SitePt } from "../../../idiomas/SitePt";
import { metadadosDaPagina } from "../../../lib/metadados";
import { Regras } from "../../../telas/Regras";

export const metadata = metadadosDaPagina(site, "regras");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="regras">
      <SitePt>
        <Regras />
      </SitePt>
    </Moldura>
  );
}
