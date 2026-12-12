import { createRequire } from "node:module";
import {
  type Base,
  codificarRespostas,
  decodificarRespostas,
  NAO_SEI,
  type Respostas,
  validarRespostas,
} from "@alinhavo/motor";
import { describe, expect, it } from "vitest";
import type { ArquivoDoProjeto } from "../src/codigo/arquivos.js";
import { colunasDasMigracoes } from "../src/codigo/colunas.js";
import {
  pistasDeConferencia,
  procurarDivergencias,
  trechosDaDivergencia,
} from "../src/divergencia/index.js";
import { nomeDoPacote } from "../src/divergencia/sinais.js";

const base = createRequire(import.meta.url)("@alinhavo/regras/base.json") as Base;

// Uma página de divulgação, sem contas e sem nada gravado.
const vitrine: Respostas = {
  publico: "clientes",
  contas: "nao",
  dados_pessoais: "nao",
  pagamento: "nao",
  arquivos: "nao",
  texto_visivel: "nao",
  formulario_aberto: "nao",
  servicos_externos: "nao",
};

const comContas: Respostas = {
  ...vitrine,
  contas: "sim",
  forma_de_entrar: "senha",
  dados_de_cada_um: "nao",
  papeis: "nao",
  outros_negocios: "nao",
  dados_pessoais: "sim",
  dados_sensiveis: "nao",
};

const arquivo = (caminho: string, texto: string): ArquivoDoProjeto => ({
  caminho,
  noRepositorio: true,
  texto,
});

const migracao = (texto: string) => arquivo("supabase/migrations/20261201000000_inicio.sql", texto);

const LOGIN = arquivo(
  "src/pages/Entrar.tsx",
  "const { error } = await supabase.auth.signInWithPassword({ email, password });\n",
);

function divergencias(respostas: Respostas, arquivos: ArquivoDoProjeto[]) {
  return procurarDivergencias(base, respostas, arquivos);
}

describe("divergência entre o código e as respostas", () => {
  it("acha login num app que respondeu não ter contas e traz os requisitos que faltam", () => {
    const { divergencias: lista, respostasCorrigidas } = divergencias(vitrine, [LOGIN]);
    const contas = lista.find((d) => d.pergunta === "contas");
    expect(contas?.respostaAtual).toBe("Não, qualquer um usa sem entrar.");
    expect(contas?.respostaSugerida).toBe("Sim.");
    expect(contas?.requisitosNovos.map((r) => r.id)).toContain("AC-01");
    expect(contas && trechosDaDivergencia(contas)).toEqual([
      "src/pages/Entrar.tsx:1, login (.auth.signInWithPassword)",
    ]);
    // O login também guarda o e-mail, que é dado pessoal.
    expect(lista.map((d) => d.pergunta)).toEqual(["contas", "dados_pessoais"]);
    expect(respostasCorrigidas).toMatchObject({ contas: "sim", dados_pessoais: "sim" });
  });

  it("não diverge quando a resposta já é sim ou não sei", () => {
    expect(divergencias(comContas, [LOGIN]).divergencias).toEqual([]);
    const naoSei = { ...vitrine, contas: NAO_SEI, dados_pessoais: NAO_SEI };
    expect(divergencias(naoSei, [LOGIN]).divergencias).toEqual([]);
  });

  it("não repete numa pergunta dependente os requisitos que a correção anterior já trouxe", () => {
    const papeis = migracao(
      "create table public.user_roles (user_id uuid references auth.users, role text);\n",
    );
    const { divergencias: lista } = divergencias(vitrine, [LOGIN, papeis]);
    expect(lista.map((d) => d.pergunta)).not.toContain("papeis");

    // Com contas já certas, a resposta "não" sobre papéis diverge sozinha.
    const sozinha = divergencias(comContas, [papeis]).divergencias;
    expect(sozinha.map((d) => d.pergunta)).toEqual(["papeis"]);
    expect(sozinha[0]?.requisitosNovos.map((r) => r.id)).toContain("AC-05");
  });

  it("lê colunas de create table e alter table, e ignora comentário e parâmetro de função", () => {
    const sql = migracao(
      [
        "create table if not exists public.clientes (",
        "  id uuid primary key,",
        "  -- cpf text,",
        '  "Email" citext not null,',
        "  telefone public.telefone_br,",
        "  constraint um unique (id)",
        ");",
        "alter table public.clientes add column data_nascimento date;",
        "create function public.buscar(cpf text) returns void language sql as $$ select 1 $$;",
      ].join("\n"),
    );
    expect(colunasDasMigracoes([sql]).map((c) => `${c.tabela}.${c.coluna}:${c.linha}`)).toEqual([
      "public.clientes.id:2",
      "public.clientes.email:4",
      "public.clientes.telefone:5",
      "public.clientes.data_nascimento:8",
    ]);
    const lista = divergencias(vitrine, [sql]).divergencias;
    expect(lista.map((d) => d.pergunta)).toEqual(["dados_pessoais"]);
    expect(lista[0]?.sinais.map((s) => s.evidencia)).not.toContainEqual(
      expect.stringContaining("cpf"),
    );
  });

  it("acha dado sensível numa resposta que diz não ter", () => {
    const sql = migracao("create table public.fichas (id uuid, alergias text, cliente uuid);\n");
    const lista = divergencias(comContas, [sql]).divergencias;
    expect(lista.map((d) => [d.pergunta, d.respostaSugerida])).toEqual([
      ["dados_sensiveis", "Sim."],
    ]);
  });

  it("acha tabela de texto que outras pessoas leem pelo nome, com dígitos e aspas", () => {
    for (const nome of ["public.avaliacoes", '"reviews"', "comments"]) {
      const sql = migracao(`create table ${nome} (id uuid, nota int2, texto text);`);
      const lista = divergencias(vitrine, [sql]).divergencias;
      expect(lista.map((d) => d.pergunta)).toContain("texto_visivel");
    }
    const outra = migracao("create table public.avaliacoes2026 (id uuid);");
    expect(divergencias(vitrine, [outra]).divergencias.map((d) => d.pergunta)).not.toContain(
      "texto_visivel",
    );
  });

  it("acha pagamento pela dependência e pela coluna de cartão, e não diverge de quem já disse sim", () => {
    const arquivos = [
      arquivo("package.json", JSON.stringify({ dependencies: { stripe: "14.0.0" } }, null, 2)),
      migracao("create table public.cartoes (id uuid, numero_cartao text);"),
    ];
    const pagamento = divergencias(vitrine, arquivos).divergencias.find(
      (d) => d.pergunta === "pagamento",
    );
    expect(pagamento?.requisitosNovos.map((r) => r.id)).toEqual(["PAG-01", "PAG-02", "PAG-03"]);
    expect(pagamento?.sinais.map((s) => s.arquivo)).toEqual([
      "package.json",
      "supabase/migrations/20261201000000_inicio.sql",
    ]);
    // Na base, guardar cartão não traz requisito além dos de quem cobra por plataforma.
    const plataforma = divergencias({ ...vitrine, pagamento: "plataforma" }, arquivos);
    expect(plataforma.divergencias.map((d) => d.pergunta)).not.toContain("pagamento");
  });

  it("acha pacotes importados nas Edge Functions e chamadas diretas a serviços", () => {
    const funcao = arquivo(
      "supabase/functions/avisar/index.ts",
      'import Stripe from "npm:stripe@14";\nawait fetch("https://api.resend.com/emails", { method: "POST" });\n',
    );
    const perguntas = divergencias(vitrine, [funcao]).divergencias.map((d) => d.pergunta);
    expect(perguntas).toEqual(["pagamento", "servicos_externos"]);
  });

  it("acha envio de arquivo pelo campo do formulário e pelo storage", () => {
    for (const texto of [
      '<input type="file" accept="image/*" />',
      'await supabase.storage.from("fotos").upload(caminho, arquivo);',
    ]) {
      const lista = divergencias(vitrine, [arquivo("src/Perfil.tsx", texto)]).divergencias;
      expect(
        lista.map((d) => d.pergunta),
        texto,
      ).toEqual(["arquivos"]);
    }
  });

  it("acha gravação sem login nas políticas, mas não nas que exigem login", () => {
    const abertas = [
      'create policy "contato" on public.contatos for insert to anon with check (true);',
      'create policy "lista" on public.espera for insert with check (true);',
      'create policy "tudo" on public.pedidos for all to public using (true) with check (true);',
    ];
    for (const politica of abertas) {
      const lista = divergencias(vitrine, [migracao(politica)]).divergencias;
      expect(
        lista.map((d) => d.pergunta),
        politica,
      ).toEqual(["formulario_aberto"]);
    }
    const fechada = migracao(
      'create policy "meus" on public.pedidos for insert to authenticated with check (auth.uid() = user_id);',
    );
    const lista = divergencias(comContas, [fechada]).divergencias;
    expect(lista.map((d) => d.pergunta)).not.toContain("formulario_aberto");
  });

  it("as respostas corrigidas passam na validação que o init faz", () => {
    const { respostasCorrigidas } = divergencias(vitrine, [LOGIN]);
    const { respostas } = decodificarRespostas(
      codificarRespostas(base.versao, respostasCorrigidas),
    );
    expect(() => validarRespostas(base, respostas)).not.toThrow();
    // As perguntas que aparecem com a correção ficam sem resposta, e contam como "Não sei".
    expect(respostas.forma_de_entrar).toBeUndefined();
  });
});

describe("nome do pacote num import", () => {
  it.each([
    ["stripe", "stripe"],
    ["npm:stripe@14.2.0", "stripe"],
    ["npm:@supabase/supabase-js@2", "@supabase/supabase-js"],
    ["https://esm.sh/resend@2.0.0", "resend"],
    ["https://esm.sh/@stripe/stripe-js@2?target=deno", "@stripe/stripe-js"],
    ["@/components/ui/button", undefined],
    ["./local", undefined],
    ["node:fs", undefined],
    ["openai/resources", "openai"],
  ])("%s", (especificador, nome) => {
    expect(nomeDoPacote(especificador)).toBe(nome);
  });
});

describe("pistas para conferir à mão", () => {
  it("lista as colunas com dado pessoal e aponta as que o código não cita", () => {
    const arquivos = [
      migracao("create table public.clientes (id uuid, full_name text, cpf text, alergias text);"),
      arquivo("src/Perfil.tsx", "<p>{cliente.full_name}</p>\n"),
    ];
    expect(pistasDeConferencia(arquivos)["LGPD-01"]).toBe(
      "as migrações têm estas colunas com dado pessoal: public.clientes.full_name, public.clientes.cpf, public.clientes.alergias. Nenhum arquivo de código cita public.clientes.cpf, public.clientes.alergias, então confira se o app precisa delas.",
    );
  });

  it("sem coluna com dado pessoal, não tem pista", () => {
    expect(
      pistasDeConferencia([migracao("create table public.servicos (id uuid, nome text);")]),
    ).toEqual({});
  });
});
