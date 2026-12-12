import type { Metadata } from "next";
import { Bricolage_Grotesque, Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// O next/font baixa as fontes na compilação e serve junto com o site. O
// navegador de quem responde nunca fala com o Google.
const texto = Inter({ subsets: ["latin"], variable: "--fonte-texto" });
const titulo = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--fonte-titulo",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--fonte-mono",
});

export const metadata: Metadata = {
  title: { default: "Alinhavo", template: "%s | Alinhavo" },
  description:
    "Antes de pedir o app para a IA, descubra as regras de segurança que ele precisa ter. Depois, confira se ele cumpre.",
  referrer: "no-referrer",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${texto.variable} ${titulo.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
