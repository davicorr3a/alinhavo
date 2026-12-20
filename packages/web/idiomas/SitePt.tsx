"use client";

// Cada língua tem o seu arquivo para a página só baixar a base e os textos dela.
import type { ReactNode } from "react";
import { ContextoDoSite } from "../lib/contexto";
import { site } from "./pt";

export function SitePt({ children }: { children: ReactNode }) {
  return <ContextoDoSite value={site}>{children}</ContextoDoSite>;
}
