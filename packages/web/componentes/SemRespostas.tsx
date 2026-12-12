import Link from "next/link";

/** O que as telas mostram quando o endereço não tem respostas. */
export function SemRespostas({ erro }: { erro?: string | undefined }) {
  return (
    <div className="cartao" style={{ maxWidth: 640 }}>
      <h1 className="titulo-secao">
        {erro ? "Não deu para ler as respostas" : "Ainda não há respostas"}
      </h1>
      <p className="intro">
        {erro ??
          "As respostas da entrevista ficam no endereço da página. Este endereço não tem nenhuma, então comece pela entrevista ou abra o link que você salvou."}
      </p>
      <div className="acoes">
        <Link href="/ferramenta/" className="botao">
          Começar a entrevista
        </Link>
      </div>
    </div>
  );
}
