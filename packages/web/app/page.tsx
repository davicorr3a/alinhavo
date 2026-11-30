import { type Base, gerarRequisitos } from "@alinhavo/motor";
import base from "@alinhavo/regras/base.json";

export default function Inicio() {
  const total = gerarRequisitos(base as Base, {}).length;

  return (
    <main>
      <h1>Alinhavo</h1>
      <p>Antes de pedir o app para a IA, descubra as regras de segurança que ele precisa ter.</p>
      <p>
        A entrevista ainda está em construção. Hoje a base tem {base.perguntas.length} perguntas e{" "}
        {total} requisitos.
      </p>
      <p>Suas respostas não saem deste navegador.</p>
    </main>
  );
}
