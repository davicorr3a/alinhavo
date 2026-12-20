"use client";

import { createContext, useContext } from "react";
import type { Site } from "./site";

const Contexto = createContext<Site | undefined>(undefined);
export const ContextoDoSite = Contexto;

/** A versão do site em que a tela está: base, textos e endereços da mesma língua. */
export function useSite(): Site {
  const site = useContext(Contexto);
  if (!site) throw new Error("Tela fora do SitePt ou do SiteEn.");
  return site;
}
