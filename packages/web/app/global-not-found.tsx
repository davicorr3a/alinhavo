import type { Metadata } from "next";
import Link from "next/link";
import { Documento, LANG } from "../componentes/Documento";
import { Marca } from "../componentes/Moldura";
import { ROTAS } from "../lib/site";
import { en } from "../textos/en";
import { pt } from "../textos/pt";

export const metadata: Metadata = { title: `${pt.naoEncontrada.titulo} | Alinhavo` };

// O mesmo arquivo responde por qualquer endereço errado, então vai nas duas línguas.
export default function NaoEncontrada() {
  return (
    <Documento idioma="pt">
      <header className="cabecalho">
        <Marca inicio={ROTAS.pt.inicio} />
      </header>
      <main className="conteudo pagina">
        {([pt, en] as const).map((t) => (
          <div key={t.nomeDaLingua} lang={t === pt ? LANG.pt : LANG.en} className="cartao">
            {t === pt ? (
              <h1 className="titulo-secao">{t.naoEncontrada.titulo}</h1>
            ) : (
              <h2 className="titulo-secao">{t.naoEncontrada.titulo}</h2>
            )}
            <p className="intro">{t.naoEncontrada.texto}</p>
            <div className="acoes">
              <Link href={t === pt ? ROTAS.pt.inicio : ROTAS.en.inicio} className="botao">
                {t.naoEncontrada.inicio}
              </Link>
            </div>
          </div>
        ))}
      </main>
    </Documento>
  );
}
