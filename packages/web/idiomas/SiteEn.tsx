"use client";

import type { ReactNode } from "react";
import { ContextoDoSite } from "../lib/contexto";
import { site } from "./en";

export function SiteEn({ children }: { children: ReactNode }) {
  return <ContextoDoSite value={site}>{children}</ContextoDoSite>;
}
