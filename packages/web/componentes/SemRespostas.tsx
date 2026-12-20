import Link from "next/link";
import { useSite } from "../lib/contexto";

/** O que as telas mostram quando o endereço não tem respostas. */
export function SemRespostas({ erro }: { erro?: string | undefined }) {
  const { t, rotas } = useSite();
  return (
    <div className="cartao" style={{ maxWidth: 640 }}>
      <h1 className="titulo-secao">{erro ? t.semRespostas.tituloDoErro : t.semRespostas.titulo}</h1>
      <p className="intro">{erro ?? t.semRespostas.texto}</p>
      <div className="acoes">
        <Link href={rotas.ferramenta} className="botao">
          {t.geral.comecar}
        </Link>
      </div>
    </div>
  );
}
