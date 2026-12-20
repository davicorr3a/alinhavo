"use client";

import type { Base } from "@alinhavo/motor";
import { useCallback, useSyncExternalStore } from "react";
import { useSite } from "./contexto";
import { type Estado, escreverEstado, lerEstado } from "./estado";
import { assinarFragmento, MUDOU } from "./fragmento";
import type { Pagina, Site } from "./site";

// O mesmo fragmento devolve o mesmo objeto, como o React exige do snapshot.
let ultimoFragmento: string | undefined;
let ultimaBase: Base | undefined;
let ultimoEstado: Estado | undefined;

function estadoAtual(site: Site): Estado {
  const fragmento = window.location.hash;
  if (fragmento !== ultimoFragmento || site.base !== ultimaBase || !ultimoEstado) {
    ultimoFragmento = fragmento;
    ultimaBase = site.base;
    ultimoEstado = lerEstado(fragmento, site);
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
  const site = useSite();
  const { base, rotas } = site;
  const estado = useSyncExternalStore(
    assinarFragmento,
    () => estadoAtual(site),
    () => undefined,
  );

  const mudar = useCallback(
    (novo: Estado) => {
      const fragmento = escreverEstado(novo, base);
      // replaceState para o botão de voltar do navegador sair da entrevista, e
      // não desfazer uma resposta por vez.
      window.history.replaceState(null, "", `${window.location.pathname}${fragmento}`);
      window.dispatchEvent(new Event(MUDOU));
    },
    [base],
  );

  /**
   * O endereço de outra tela levando o estado junto. Use com `<a>`, e não com o
   * Link do Next: quando uma versão nova do site entra no ar com a página aberta,
   * o Link recarrega sem o fragmento, e as respostas se perdem.
   */
  const link = (pagina: Pagina, extra = ""): string => {
    const fragmento = estado ? escreverEstado(estado, base) : "";
    const junto = [fragmento.replace(/^#/, ""), extra].filter(Boolean).join("&");
    return junto ? `${rotas[pagina]}#${junto}` : rotas[pagina];
  };

  return { estado, mudar, link };
}
