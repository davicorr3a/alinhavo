#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import {
  type Base,
  decodificarRespostas,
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

const ARQUIVO_RESPOSTAS = "seguranca.json";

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
  .action((codigo: string) => {
    const { versao, respostas } = decodificarRespostas(codigo);
    validarRespostas(base, respostas);
    writeFileSync(ARQUIVO_RESPOSTAS, `${JSON.stringify({ versao, respostas }, null, 2)}\n`);
    const total = gerarRequisitos(base, respostas).length;
    console.log(
      `Respostas salvas em ${ARQUIVO_RESPOSTAS}. Seu app tem ${total} requisitos para cumprir.`,
    );
  });

type Situacao = "conferido" | "falhou" | "não conferido" | "a conferir";

// O que a verificação de acesso confere hoje: o dono de cada registro (AC-01),
// a regra aplicada no banco (AC-02) e a Row Level Security ligada em todas as
// tabelas (AC-03). Os outros requisitos da camada de testes de acesso, como o
// isolamento entre negócios, ainda não têm checagem e não podem sair como
// conferidos junto com estes.
const CONFERIDOS_PELO_ACESSO = new Set(["AC-01", "AC-02", "AC-03"]);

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
    const precisaAcesso = requisitos.some((r) => CONFERIDOS_PELO_ACESSO.has(r.id));
    const exigirDono = requisitos.some((r) => r.id === "AC-01");
    const acesso = precisaAcesso ? await conferirAcesso(process.cwd(), exigirDono) : undefined;

    const situacoes = requisitos.map((requisito): [Requisito, Situacao] => [
      requisito,
      CONFERIDOS_PELO_ACESSO.has(requisito.id) && acesso ? acesso.situacao : "a conferir",
    ]);
    const largura = Math.max(...situacoes.map(([, s]) => s.length)) + 2;
    const larguraId = Math.max(...situacoes.map(([r]) => r.id.length));
    for (const [requisito, situacao] of situacoes) {
      console.log(
        `${`[${situacao}]`.padEnd(largura + 1)} ${requisito.id.padEnd(larguraId)}  ${requisito.titulo}`,
      );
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
