import type { Metadata } from "next";
import { type Pagina, ROTAS, type Site } from "./site";

export function metadadosDoSite({ t }: Site): Metadata {
  return {
    metadataBase: new URL("https://usealinhavo.vercel.app"),
    title: { default: "Alinhavo", template: "%s | Alinhavo" },
    description: t.descricao,
    referrer: "no-referrer",
  };
}

/** O título da página e o endereço dela em cada língua, para os buscadores. */
export function metadadosDaPagina({ t, rotas }: Site, pagina: Pagina): Metadata {
  return {
    ...(pagina !== "inicio" && { title: t.titulos[pagina] }),
    alternates: {
      canonical: rotas[pagina],
      languages: { "pt-BR": ROTAS.pt[pagina], en: ROTAS.en[pagina] },
    },
  };
}
