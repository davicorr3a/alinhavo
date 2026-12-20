import { dependeDeConferenciaManual, type Fonte, type Requisito } from "@alinhavo/motor";
import { useSite } from "../lib/contexto";

export function EtiquetaDeNivel({ requisito }: { requisito: Requisito }) {
  const { t } = useSite();
  return <span className={`etiqueta ${requisito.nivel}`}>{t.nivel[requisito.nivel].singular}</span>;
}

/** Como a regra é conferida de verdade, segundo o que a verificação da CLI cobre. */
export function EtiquetaDeConferencia({ requisito }: { requisito: Requisito }) {
  const { t } = useSite();
  return dependeDeConferenciaManual(requisito.id) ? (
    <span className="etiqueta manual">{t.geral.voceConfere}</span>
  ) : (
    <span className="etiqueta automatica">{t.geral.confereSozinha}</span>
  );
}

function nomeDaFonte(fonte: Fonte): string {
  if (fonte.tipo === "asvs") return `ASVS ${fonte.id}`;
  if (fonte.tipo === "lgpd") return `LGPD ${fonte.id}`;
  if (fonte.tipo === "anpd") return `ANPD, ${fonte.id}`;
  return fonte.id;
}

export function Fontes({ requisito }: { requisito: Requisito }) {
  const { t } = useSite();
  return (
    <p className="fontes">
      {t.geral.fontes}{" "}
      {requisito.fontes.map((fonte, i) => (
        <span key={`${fonte.tipo}-${fonte.id}`}>
          {i > 0 && " · "}
          {fonte.url ? <a href={fonte.url}>{nomeDaFonte(fonte)}</a> : nomeDaFonte(fonte)}
        </span>
      ))}
    </p>
  );
}
