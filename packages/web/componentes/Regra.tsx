import { dependeDeConferenciaManual, type Fonte, type Requisito } from "@alinhavo/motor";
import { NIVEIS } from "../lib/painel";

export function EtiquetaDeNivel({ requisito }: { requisito: Requisito }) {
  const nivel = NIVEIS.find((n) => n.id === requisito.nivel);
  return <span className={`etiqueta ${requisito.nivel}`}>{nivel?.singular}</span>;
}

/** Como a regra é conferida de verdade, segundo o que a verificação da CLI cobre. */
export function EtiquetaDeConferencia({ requisito }: { requisito: Requisito }) {
  return dependeDeConferenciaManual(requisito.id) ? (
    <span className="etiqueta manual">Você confere com o roteiro</span>
  ) : (
    <span className="etiqueta automatica">A verificação confere sozinha</span>
  );
}

function nomeDaFonte(fonte: Fonte): string {
  if (fonte.tipo === "asvs") return `ASVS ${fonte.id}`;
  if (fonte.tipo === "lgpd") return `LGPD ${fonte.id}`;
  if (fonte.tipo === "anpd") return `ANPD, ${fonte.id}`;
  return fonte.id;
}

export function Fontes({ requisito }: { requisito: Requisito }) {
  return (
    <p className="fontes">
      Fontes:{" "}
      {requisito.fontes.map((fonte, i) => (
        <span key={`${fonte.tipo}-${fonte.id}`}>
          {i > 0 && " · "}
          {fonte.url ? <a href={fonte.url}>{nomeDaFonte(fonte)}</a> : nomeDaFonte(fonte)}
        </span>
      ))}
    </p>
  );
}
