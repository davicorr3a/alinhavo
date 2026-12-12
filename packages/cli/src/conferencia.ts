import {
  type Base,
  CONFERIDO_POR,
  codificarRespostas,
  gerarRequisitos,
  type Requisito,
  type Respostas,
} from "@alinhavo/motor";
import {
  BancoIndisponivel,
  bancoDoSupabaseLocal,
  ehProjetoSupabase,
  lerArquivosDeTeste,
  lerMigracoesForaDoSupabase,
  type Problema,
  verificarAcesso,
} from "./acesso/index.js";
import { lerArquivosDoProjeto, verificarCodigo } from "./codigo/index.js";
import type { ProblemaDeCodigo } from "./codigo/problema.js";
import {
  type Divergencia,
  pistasDeConferencia,
  procurarDivergencias,
} from "./divergencia/index.js";
import type { ConferenciasManuais } from "./projeto.js";

export type Situacao =
  | "conferido"
  | "conferido à mão"
  | "falhou"
  | "falta fazer"
  | "não conferido"
  | "a conferir";

export interface Conferencia {
  /** `data` vem nas situações marcadas no roteiro guiado, no formato AAAA-MM-DD. */
  situacoes: { requisito: Requisito; situacao: Situacao; data?: string }[];
  problemasNoCodigo: ProblemaDeCodigo[];
  problemasDeAcesso: Problema[];
  /** Respostas que o código contradiz (camada 3). */
  divergencias: Divergencia[];
  /** O que a leitura do projeto sabe sobre requisitos conferidos à mão, por requisito. */
  pistas: Record<string, string>;
  /** O código para o init com as respostas corrigidas, quando há divergência. */
  codigoCorrigido?: string;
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
  manuais: ConferenciasManuais = {},
): Promise<Conferencia> {
  const requisitos = gerarRequisitos(base, respostas);
  const ids = new Set(requisitos.map((r) => r.id));
  const arquivos = lerArquivosDoProjeto(raiz);
  const problemasNoCodigo = verificarCodigo(raiz, arquivos).filter((p) => ids.has(p.requisito));
  const { divergencias, respostasCorrigidas } = procurarDivergencias(base, respostas, arquivos);
  const reprovadosNoCodigo = new Set(problemasNoCodigo.map((p) => p.requisito));

  const precisaAcesso = requisitos.some((r) => CONFERIDO_POR[r.id] === "acesso");
  const acesso = precisaAcesso ? await conferirAcesso(raiz, ids.has("AC-01")) : undefined;

  // Problema achado pela verificação automática vale mais que a marcação
  // manual: quem marcou pode ter conferido antes de o código mudar.
  const situacaoDe = (id: string): { situacao: Situacao; data?: string } => {
    if (reprovadosNoCodigo.has(id)) return { situacao: "falhou" };
    const origem = CONFERIDO_POR[id];
    if (origem === "acesso" && acesso) return { situacao: acesso.situacao };
    if (origem === "codigo") return { situacao: "conferido" };
    const manual = manuais[id];
    if (manual) {
      const situacao = manual.resultado === "conferido" ? "conferido à mão" : "falta fazer";
      return { situacao, data: manual.data };
    }
    return { situacao: "a conferir" };
  };
  return {
    situacoes: requisitos.map((requisito) => ({ requisito, ...situacaoDe(requisito.id) })),
    problemasNoCodigo,
    problemasDeAcesso: acesso?.problemas ?? [],
    divergencias,
    pistas: pistasDeConferencia(arquivos),
    ...(divergencias.length > 0 && {
      codigoCorrigido: codificarRespostas(base.versao, respostasCorrigidas),
    }),
    ...(acesso?.motivo && { acessoNaoConferido: acesso.motivo }),
  };
}
