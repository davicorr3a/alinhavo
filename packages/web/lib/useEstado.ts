"use client";

import { useCallback, useSyncExternalStore } from "react";
import { base } from "./base";
import { type Estado, escreverEstado, lerEstado } from "./estado";

const MUDOU = "alinhavo:estado";

function assinar(avisar: () => void) {
  window.addEventListener("hashchange", avisar);
  window.addEventListener(MUDOU, avisar);
  return () => {
    window.removeEventListener("hashchange", avisar);
    window.removeEventListener(MUDOU, avisar);
  };
}

// O mesmo fragmento devolve o mesmo objeto, como o React exige do snapshot.
let ultimoFragmento: string | undefined;
let ultimoEstado: Estado | undefined;

function estadoAtual(): Estado {
  const fragmento = window.location.hash;
  if (fragmento !== ultimoFragmento || !ultimoEstado) {
    ultimoFragmento = fragmento;
    ultimoEstado = lerEstado(fragmento, base);
  }
  return ultimoEstado;
}

/**
 * O estado do site, lido do fragmento do endereço. No HTML gerado na
 * compilação não existe fragmento, então `estado` vem undefined até a página
 * abrir no navegador; as telas mostram um espaço vazio nesse instante, em vez
 * de piscar a tela de "sem respostas".
 */
export function useEstado() {
  const estado = useSyncExternalStore(assinar, estadoAtual, () => undefined);

  const mudar = useCallback((novo: Estado) => {
    const fragmento = escreverEstado(novo, base);
    // replaceState para o botão de voltar do navegador sair da entrevista, e
    // não desfazer uma resposta por vez.
    window.history.replaceState(null, "", `${window.location.pathname}${fragmento}`);
    window.dispatchEvent(new Event(MUDOU));
  }, []);

  return { estado, mudar };
}

/**
 * O endereço de outra tela levando o estado junto. Use com `<a>`, e não com o
 * Link do Next: quando uma versão nova do site entra no ar com a página aberta,
 * o Link recarrega sem o fragmento, e as respostas se perdem.
 */
export function linkPara(caminho: string, estado: Estado | undefined, extra = ""): string {
  const fragmento = estado ? escreverEstado(estado, base) : "";
  const junto = [fragmento.replace(/^#/, ""), extra].filter(Boolean).join("&");
  return junto ? `${caminho}#${junto}` : caminho;
}
