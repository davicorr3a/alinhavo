import { Moldura } from "../../../componentes/Moldura";
import { site } from "../../../idiomas/en";
import { metadadosDaPagina } from "../../../lib/metadados";
import { Inicio } from "../../../telas/Inicio";

export const metadata = metadadosDaPagina(site, "inicio");

export default function Pagina() {
  return (
    <Moldura site={site} pagina="inicio">
      <Inicio site={site} />
    </Moldura>
  );
}
