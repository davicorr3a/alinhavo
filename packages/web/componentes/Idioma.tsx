"use client";

import { type ReactNode, useSyncExternalStore } from "react";
import { assinarFragmento } from "../lib/fragmento";

/**
 * Um link para a mesma página na outra língua, levando o fragmento junto: quem
 * troca no meio da entrevista não perde as respostas.
 */
export function LinkDeIdioma({
  href,
  lang,
  children,
}: {
  href: string;
  lang: string;
  children: ReactNode;
}) {
  const fragmento = useSyncExternalStore(
    assinarFragmento,
    () => window.location.hash,
    () => "",
  );
  return (
    <a href={`${href}${fragmento}`} hrefLang={lang} lang={lang}>
      {children}
    </a>
  );
}

const semAviso = () => () => {};

/**
 * Aparece quando o navegador está na outra língua. O site não redireciona
 * sozinho nem guarda a escolha, porque isso pediria um cookie.
 */
export function AvisoDeIdioma({
  na,
  lang,
  children,
}: {
  na: "pt" | "en";
  lang: string;
  children: ReactNode;
}) {
  const mostrar = useSyncExternalStore(
    semAviso,
    () => {
      const portugues = navigator.languages.map((l) => l.toLowerCase().startsWith("pt"));
      // Na página em português, basta a pessoa ter o português em algum lugar da lista.
      return na === "pt" ? !portugues.includes(true) : portugues[0] === true;
    },
    () => false,
  );
  return mostrar ? (
    <p className="conteudo miudo aviso-de-idioma" lang={lang}>
      {children}
    </p>
  ) : null;
}
