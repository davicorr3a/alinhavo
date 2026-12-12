import Link from "next/link";

const REPOSITORIO = "https://github.com/davicorr3a/alinhavo";

export function Marca() {
  return (
    <Link href="/" className="marca">
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden="true">
        <path
          d="M3 21c5-9 10-13 24-12"
          stroke="#2A43C6"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="4 4"
        />
        <circle cx="26" cy="9" r="2.5" fill="#2A43C6" />
      </svg>
      <span>alinhavo</span>
    </Link>
  );
}

/** Cabeçalho do início, com a navegação. */
export function Cabecalho() {
  return (
    <header className="cabecalho">
      <Marca />
      <nav aria-label="Principal">
        <Link href="/#como">Como funciona</Link>
        <Link href="/conferir/">Verificação</Link>
        <Link href="/#privacidade">Privacidade</Link>
        <a href={REPOSITORIO}>Código aberto</a>
      </nav>
    </header>
  );
}

/** Cabeçalho das telas com respostas, que lembra onde elas ficam. */
export function CabecalhoDaEntrevista() {
  return (
    <header className="cabecalho">
      <Marca />
      <span className="aviso-privado">Suas respostas ficam só neste navegador</span>
    </header>
  );
}

export function Rodape() {
  return (
    <footer className="rodape">
      <div>
        <span>
          Código aberto, licença MIT. As regras derivam do OWASP ASVS 5.0 e seguem a licença CC
          BY-SA 4.0.
        </span>
        <a href={REPOSITORIO}>Código no GitHub</a>
      </div>
    </footer>
  );
}
