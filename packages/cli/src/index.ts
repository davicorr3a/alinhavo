#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import {
  type Base,
  decodificarRespostas,
  FORMATOS,
  type Formato,
  gerarEntrega,
  gerarRequisitos,
  type Requisito,
  type Respostas,
  validarRespostas,
} from "@alinhavo/motor";
import { Command } from "commander";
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
import { gravarEntrega, type Resultado } from "./entrega.js";

const ARQUIVO_RESPOSTAS = "seguranca.json";

const FORMATOS_COM_ARQUIVO = (Object.keys(FORMATOS) as Formato[]).filter(
  (formato) => "arquivo" in FORMATOS[formato],
);

const MENSAGEM_DA_ENTREGA: Record<Resultado, (arquivo: string) => string> = {
  criado: (arquivo) => `Regras gravadas em ${arquivo}.`,
  acrescentado: (arquivo) =>
    `Regras acrescentadas ao fim do ${arquivo}, entre marcadores. O que já estava no arquivo ficou como estava.`,
  atualizado: (arquivo) => `Regras atualizadas em ${arquivo}.`,
};

const require = createRequire(import.meta.url);
const base = require("@alinhavo/regras/base.json") as Base;

function lerRespostas(): Respostas {
  if (!existsSync(ARQUIVO_RESPOSTAS)) {
    console.error(`Não achei o ${ARQUIVO_RESPOSTAS} nesta pasta. Rode "alinhavo init" primeiro.`);
    process.exit(1);
  }
  const conteudo = JSON.parse(readFileSync(ARQUIVO_RESPOSTAS, "utf8")) as { respostas: Respostas };
  validarRespostas(base, conteudo.respostas);
  return conteudo.respostas;
}

const programa = new Command()
  .name("alinhavo")
  .description("Define e confere os requisitos mínimos de segurança de um app web.")
  .version("0.0.0");

programa
  .command("init")
  .description("Salva no projeto as respostas da entrevista feita no site.")
  .argument("<codigo>", "o código que o site mostra no fim da entrevista")
  .option(
    "--formato <formato>",
    `grava também as regras no arquivo que a ferramenta de IA lê (${FORMATOS_COM_ARQUIVO.join(", ")})`,
  )
  .action((codigo: string, opcoes: { formato?: string }) => {
    const { formato } = opcoes;
    if (formato !== undefined && !Object.hasOwn(FORMATOS, formato)) {
      throw new Error(
        `Não conheço o formato "${formato}". Use um destes: ${FORMATOS_COM_ARQUIVO.join(", ")}.`,
      );
    }
    const { versao, respostas } = decodificarRespostas(codigo);
    validarRespostas(base, respostas);
    // As regras vão primeiro: se o arquivo delas não puder ser gravado, nada muda no projeto.
    const gravada = formato
      ? gravarEntrega(process.cwd(), gerarEntrega(base, respostas, formato as Formato))
      : undefined;
    writeFileSync(ARQUIVO_RESPOSTAS, `${JSON.stringify({ versao, respostas }, null, 2)}\n`);
    const total = gerarRequisitos(base, respostas).length;
    console.log(
      `Respostas salvas em ${ARQUIVO_RESPOSTAS}. Seu app tem ${total} requisitos para cumprir.`,
    );
    if (gravada) console.log(MENSAGEM_DA_ENTREGA[gravada.resultado](gravada.arquivo));
  });

type Situacao = "conferido" | "falhou" | "não conferido" | "a conferir";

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

programa
  .command("verificar")
  .description("Confere o projeto contra os requisitos que valem para ele.")
  .option(
    "--estrito",
    "falha também quando uma verificação não pôde rodar, como os testes de acesso com o banco parado",
  )
  .action(async (opcoes: { estrito?: boolean }) => {
    const requisitos = gerarRequisitos(base, lerRespostas());
    const ids = new Set(requisitos.map((r) => r.id));
    const codigo = verificarCodigo(process.cwd()).filter((p) => ids.has(p.requisito));
    const reprovadosNoCodigo = new Set(codigo.map((p) => p.requisito));

    const precisaAcesso = requisitos.some((r) => CONFERIDO_POR[r.id] === "acesso");
    const exigirDono = ids.has("AC-01");
    const acesso = precisaAcesso ? await conferirAcesso(process.cwd(), exigirDono) : undefined;

    const situacaoDe = (id: string): Situacao => {
      if (reprovadosNoCodigo.has(id)) return "falhou";
      const origem = CONFERIDO_POR[id];
      if (origem === "acesso" && acesso) return acesso.situacao;
      if (origem === "codigo") return "conferido";
      return "a conferir";
    };
    const situacoes = requisitos.map((requisito): [Requisito, Situacao] => [
      requisito,
      situacaoDe(requisito.id),
    ]);
    const largura = Math.max(...situacoes.map(([, s]) => s.length)) + 2;
    const larguraId = Math.max(...situacoes.map(([r]) => r.id.length));
    for (const [requisito, situacao] of situacoes) {
      console.log(
        `${`[${situacao}]`.padEnd(largura + 1)} ${requisito.id.padEnd(larguraId)}  ${requisito.titulo}`,
      );
    }

    if (codigo.length > 0) {
      console.log(`\n${codigo.length} problema(s) no código:\n`);
      codigo.forEach((problema, i) => {
        const onde = problema.linha ? `${problema.arquivo}:${problema.linha}` : problema.arquivo;
        console.log(`${i + 1}. [${problema.requisito}] ${onde}`);
        console.log(`   ${problema.mensagem}`);
        console.log(`   Pedido para colar na IA:\n   ${problema.pedidoDeCorrecao}\n`);
      });
      process.exitCode = 1;
    }

    if (acesso?.motivo) {
      console.log(`\nTestes de acesso não conferidos: ${acesso.motivo}`);
      // No CI, banco que não subiu não pode virar um check verde.
      if (opcoes.estrito) process.exitCode = 1;
    }

    const problemas = acesso?.problemas ?? [];
    if (problemas.length > 0) {
      console.log(`\n${problemas.length} problema(s) nos testes de acesso:\n`);
      problemas.forEach((problema, i) => {
        console.log(`${i + 1}. ${problema.mensagem}`);
        console.log(`   Pedido para colar na IA:\n   ${problema.pedidoDeCorrecao}\n`);
      });
      process.exitCode = 1;
    }

    const restantes = situacoes.filter(([, s]) => s === "a conferir").length;
    if (restantes > 0) {
      console.log(
        `\n${restantes} requisito(s) ainda sem verificação automática. Ela está em construção.`,
      );
    }
  });

programa
  .command("relatorio")
  .description("Gera o SEGURANCA.md com os requisitos e o resultado da última verificação.")
  .action(() => {
    console.error("O relatório ainda não foi implementado.");
    process.exit(1);
  });

// Quem usa o comando não precisa ver pilha de erro, só o que deu errado.
try {
  await programa.parseAsync();
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : String(erro));
  process.exit(1);
}
