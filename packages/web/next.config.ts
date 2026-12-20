import type { NextConfig } from "next";

// Site estático: sem servidor, as respostas nunca saem do navegador.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // Com um layout raiz por língua, a página 404 só pode ser própria por este arquivo.
  experimental: { globalNotFound: true },
};

export default config;
