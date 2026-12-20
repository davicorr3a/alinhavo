"use client";

import { useState } from "react";
import { useSite } from "../lib/contexto";

/** Copia um texto para a área de transferência. Nada sai do computador. */
export function BotaoCopiar({
  texto,
  rotulo,
  classe = "botao-secundario",
}: {
  texto: string;
  rotulo: string;
  classe?: string;
}) {
  const { t } = useSite();
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      className={classe}
      onClick={async () => {
        await navigator.clipboard.writeText(texto);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
      }}
    >
      <span aria-live="polite">{copiado ? t.geral.copiado : rotulo}</span>
    </button>
  );
}

/** Baixa um texto como arquivo, gerado no próprio navegador. */
export function BotaoBaixar({ texto, arquivo }: { texto: string; arquivo: string }) {
  const { t } = useSite();
  return (
    <button
      type="button"
      className="botao-secundario"
      onClick={() => {
        const url = URL.createObjectURL(new Blob([texto], { type: "text/markdown;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = arquivo;
        link.click();
        URL.revokeObjectURL(url);
      }}
    >
      {t.geral.baixar(arquivo)}
    </button>
  );
}
