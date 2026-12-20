import type { Idioma } from "@alinhavo/motor";
import Link from "next/link";
import type { ReactNode } from "react";
import { type Pagina, ROTAS, type Site } from "../lib/site";
import { en } from "../textos/en";
import { pt } from "../textos/pt";
import { LANG } from "./Documento";
import { AvisoDeIdioma, LinkDeIdioma } from "./Idioma";

const REPOSITORIO = "https://github.com/davicorr3a/alinhavo";

const OUTRO: Readonly<Record<Idioma, { idioma: Idioma; nome: string; convite: string }>> = {
  pt: { idioma: "en", nome: en.nomeDaLingua, convite: en.convite },
  en: { idioma: "pt", nome: pt.nomeDaLingua, convite: pt.convite },
};

export function Marca({ inicio }: { inicio: string }) {
  return (
    <Link href={inicio} className="marca">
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

/**
 * Cabeçalho e rodapé. As páginas abertas mostram a navegação; as que têm
 * respostas lembram onde elas ficam.
 */
export function Moldura({
  site,
  pagina,
  children,
}: {
  site: Site;
  pagina: Pagina;
  children: ReactNode;
}) {
  const { idioma, t, rotas } = site;
  const outro = OUTRO[idioma];
  const naOutra = { href: ROTAS[outro.idioma][pagina], lang: LANG[outro.idioma] };
  const troca = <LinkDeIdioma {...naOutra}>{outro.nome}</LinkDeIdioma>;
  return (
    <>
      <header className="cabecalho">
        <Marca inicio={rotas.inicio} />
        {pagina === "inicio" || pagina === "conferir" ? (
          <nav aria-label={t.cabecalho.navegacao}>
            <Link href={`${rotas.inicio}#como`}>{t.cabecalho.como}</Link>
            <Link href={rotas.conferir}>{t.cabecalho.conferir}</Link>
            <Link href={`${rotas.inicio}#privacidade`}>{t.cabecalho.privacidade}</Link>
            <a href={REPOSITORIO}>{t.cabecalho.codigo}</a>
            {troca}
          </nav>
        ) : (
          <div className="ao-lado">
            <span className="aviso-privado">{t.cabecalho.privado}</span>
            {troca}
          </div>
        )}
      </header>
      <AvisoDeIdioma na={idioma} lang={naOutra.lang}>
        <LinkDeIdioma {...naOutra}>{outro.convite}</LinkDeIdioma>
      </AvisoDeIdioma>
      {children}
      <footer className="rodape">
        <div>
          <span>{t.rodape.licenca}</span>
          <a href={REPOSITORIO}>{t.rodape.codigo}</a>
        </div>
      </footer>
    </>
  );
}
