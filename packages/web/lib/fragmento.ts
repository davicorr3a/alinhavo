/** Avisa quando o fragmento muda sem o navegador disparar o hashchange (replaceState). */
export const MUDOU = "alinhavo:estado";

export function assinarFragmento(avisar: () => void) {
  window.addEventListener("hashchange", avisar);
  window.addEventListener(MUDOU, avisar);
  return () => {
    window.removeEventListener("hashchange", avisar);
    window.removeEventListener(MUDOU, avisar);
  };
}
