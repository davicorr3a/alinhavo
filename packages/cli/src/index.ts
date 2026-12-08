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
  type Respostas,
  validarRespostas,
} from "@alinhavo/motor";
import { Command } from "commander";
import { conferirProjeto } from "./conferencia.js";
import { gravarEntrega, type Resultado } from "./entrega.js";
import { ARQUIVO_RELATORIO, contarSituacoes, gerarRelatorio } from "./relatorio.js";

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

programa
  .command("verificar")
  .description("Confere o projeto contra os requisitos que valem para ele.")
  .option(
    "--estrito",
    "falha também quando uma verificação não pôde rodar, como os testes de acesso com o banco parado",
  )
  .action(async (opcoes: { estrito?: boolean }) => {
    const { situacoes, problemasNoCodigo, problemasDeAcesso, acessoNaoConferido } =
      await conferirProjeto(process.cwd(), base, lerRespostas());

    const largura = Math.max(...situacoes.map(({ situacao }) => situacao.length)) + 2;
    const larguraId = Math.max(...situacoes.map(({ requisito }) => requisito.id.length));
    for (const { requisito, situacao } of situacoes) {
      console.log(
        `${`[${situacao}]`.padEnd(largura + 1)} ${requisito.id.padEnd(larguraId)}  ${requisito.titulo}`,
      );
    }

    if (problemasNoCodigo.length > 0) {
      console.log(`\n${problemasNoCodigo.length} problema(s) no código:\n`);
      problemasNoCodigo.forEach((problema, i) => {
        const onde = problema.linha ? `${problema.arquivo}:${problema.linha}` : problema.arquivo;
        console.log(`${i + 1}. [${problema.requisito}] ${onde}`);
        console.log(`   ${problema.mensagem}`);
        console.log(`   Pedido para colar na IA:\n   ${problema.pedidoDeCorrecao}\n`);
      });
      process.exitCode = 1;
    }

    if (acessoNaoConferido) {
      console.log(`\nTestes de acesso não conferidos: ${acessoNaoConferido}`);
      // No CI, banco que não subiu não pode virar um check verde.
      if (opcoes.estrito) process.exitCode = 1;
    }

    if (problemasDeAcesso.length > 0) {
      console.log(`\n${problemasDeAcesso.length} problema(s) nos testes de acesso:\n`);
      problemasDeAcesso.forEach((problema, i) => {
        console.log(`${i + 1}. ${problema.mensagem}`);
        console.log(`   Pedido para colar na IA:\n   ${problema.pedidoDeCorrecao}\n`);
      });
      process.exitCode = 1;
    }

    const restantes = situacoes.filter(({ situacao }) => situacao === "a conferir").length;
    if (restantes > 0) {
      console.log(
        `\n${restantes} requisito(s) ainda sem verificação automática. Ela está em construção.`,
      );
    }
  });

programa
  .command("relatorio")
  .description(`Roda a verificação e grava o ${ARQUIVO_RELATORIO} com o resultado.`)
  .action(async () => {
    const respostas = lerRespostas();
    const conferencia = await conferirProjeto(process.cwd(), base, respostas);
    writeFileSync(ARQUIVO_RELATORIO, gerarRelatorio(base, respostas, conferencia, new Date()));
    const contagem = contarSituacoes(conferencia);
    console.log(
      `Relatório gravado em ${ARQUIVO_RELATORIO}. Conferidos: ${contagem.conferido}. Falharam: ${contagem.falhou}. Não conferidos: ${contagem["não conferido"]}. A conferir: ${contagem["a conferir"]}.`,
    );
  });

// Quem usa o comando não precisa ver pilha de erro, só o que deu errado.
try {
  await programa.parseAsync();
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : String(erro));
  process.exit(1);
}
