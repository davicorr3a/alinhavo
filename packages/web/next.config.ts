import type { NextConfig } from "next";

// Site estático: sem servidor, as respostas nunca saem do navegador.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default config;
