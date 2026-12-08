import { type Base, gerarRequisitos, type Requisito, type Respostas } from "@alinhavo/motor";
import {
  BancoIndisponivel,
  bancoDoSupabaseLocal,
  ehProjetoSupabase,
  lerArquivosDeTeste,
  lerMigracoesForaDoSupabase,
  type Problema,
  verificarAcesso,
} from "./acesso/index.js";
import { verificarCodigo } from "./codigo/index.js";
import type { ProblemaDeCodigo } from "./codigo/problema.js";

export type Situacao = "conferido" | "falhou" | "não conferido" | "a conferir";

// Os requisitos que a verificação pode dar como conferidos, e qual parte dela
// precisa rodar sem problema para isso. A de acesso confere o dono de cada
// registro (AC-01), a regra aplicada no banco (AC-02) e a Row Level Security
// em todas as tabelas (AC-03); a do código procura chaves secretas (SEG-01).
// As checagens do código também reprovam requisitos que não estão aqui, como
// o AC-03 pelas migrações e o GER-01 pela versão do Next.js, mas sozinhas não
// bastam para dizê-los conferidos: uma tabela criada pelo painel não aparece
// nas migrações, e o Next.js não é a única dependência do app.
const CONFERIDO_POR: Record<string, "acesso" | "codigo"> = {
  "AC-01": "acesso",
  "AC-02": "acesso",
  "AC-03": "acesso",
  "SEG-01": "codigo",
};

export interface Conferencia {
  situacoes: { requisito: Requisito; situacao: Situacao }[];
  problemasNoCodigo: ProblemaDeCodigo[];
  problemasDeAcesso: Problema[];
  /** Por que os testes de acesso não rodaram, quando não rodaram. */
  acessoNaoConferido?: string;
}

async function conferirAcesso(
  raiz: string,
  exigirDono: boolean,
): Promise<{ situacao: Situacao; problemas: Problema[]; motivo?: string }> {
  if (!ehProjetoSupabase(raiz)) {
    return {
      situacao: "não conferido",
      problemas: [],
      motivo: "Por enquanto os testes de acesso só são conferidos em projetos Supabase.",
    };
  }
  try {
    const banco = await bancoDoSupabaseLocal(raiz);
    const migracoes = lerMigracoesForaDoSupabase(raiz);
    if (migracoes) {
      console.log(
        `As migrações estão em ${migracoes.pasta}. Vou aplicá-las numa transação desfeita a cada rodada, então o banco local precisa estar vazio.\n`,
      );
    }
    const { problemas } = await verificarAcesso(banco, lerArquivosDeTeste(raiz), {
      exigirDono,
      ...(migracoes && { preparo: migracoes.sql }),
    });
    return { situacao: problemas.length === 0 ? "conferido" : "falhou", problemas };
  } catch (erro) {
    if (erro instanceof BancoIndisponivel) {
      return { situacao: "não conferido", problemas: [], motivo: erro.message };
    }
    throw erro;
  }
}

/** Roda as verificações que existem e diz a situação de cada requisito do app. */
export async function conferirProjeto(
  raiz: string,
  base: Base,
  respostas: Respostas,
): Promise<Conferencia> {
  const requisitos = gerarRequisitos(base, respostas);
  const ids = new Set(requisitos.map((r) => r.id));
  const problemasNoCodigo = verificarCodigo(raiz).filter((p) => ids.has(p.requisito));
  const reprovadosNoCodigo = new Set(problemasNoCodigo.map((p) => p.requisito));

  const precisaAcesso = requisitos.some((r) => CONFERIDO_POR[r.id] === "acesso");
  const acesso = precisaAcesso ? await conferirAcesso(raiz, ids.has("AC-01")) : undefined;

  const situacaoDe = (id: string): Situacao => {
    if (reprovadosNoCodigo.has(id)) return "falhou";
    const origem = CONFERIDO_POR[id];
    if (origem === "acesso" && acesso) return acesso.situacao;
    if (origem === "codigo") return "conferido";
    return "a conferir";
  };
  return {
    situacoes: requisitos.map((requisito) => ({ requisito, situacao: situacaoDe(requisito.id) })),
    problemasNoCodigo,
    problemasDeAcesso: acesso?.problemas ?? [],
    ...(acesso?.motivo && { acessoNaoConferido: acesso.motivo }),
  };
}
