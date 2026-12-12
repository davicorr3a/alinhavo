#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createInterface } from "node:readline";
import {
  type Base,
  decodificarRespostas,
  dependeDeConferenciaManual,
  FORMATOS,
  type Formato,
  gerarEntrega,
  gerarRequisitos,
  validarRespostas,
} from "@alinhavo/motor";
import { Command } from "commander";
import { lerArquivosDoProjeto } from "./codigo/index.js";
import { conferirProjeto } from "./conferencia.js";
import { pistasDeConferencia, trechosDaDivergencia } from "./divergencia/index.js";
import { gravarEntrega, type Resultado } from "./entrega.js";
import {
  ARQUIVO_RESPOSTAS,
  type ArquivoDoProjeto,
  type ConferenciasManuais,
  dataDeHoje,
  gravarProjeto,
  lerConferenciasManuais,
  lerProjeto,
} from "./projeto.js";
import { ARQUIVO_RELATORIO, contarSituacoes, gerarRelatorio } from "./relatorio.js";
import { percorrerRoteiro } from "./roteiro.js";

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
const { version } = require("../package.json") as { version: string };

function lerOProjeto(): ArquivoDoProjeto & { conferenciasManuais: ConferenciasManuais } {
  const projeto = lerProjeto(process.cwd(), base);
  if (!projeto) {
    console.error(`Não achei o ${ARQUIVO_RESPOSTAS} nesta pasta. Rode "alinhavo init" primeiro.`);
    process.exit(1);
  }
  return { ...projeto, conferenciasManuais: projeto.conferenciasManuais ?? {} };
}

/**
 * Lê as respostas do roteiro linha a linha. O iterador guarda as linhas que
 * chegam antes da pergunta, o que faz a entrada redirecionada de um arquivo
 * funcionar igual à digitada.
 */
function entradaDoTerminal() {
  const leitor = createInterface({ input: process.stdin, terminal: false });
  const linhas = leitor[Symbol.asyncIterator]();
  return {
    async perguntar(texto: string): Promise<string | undefined> {
      process.stdout.write(texto);
      const { value, done } = await linhas.next();
      if (!process.stdin.isTTY) process.stdout.write("\n");
      return done ? undefined : value;
    },
    fechar: () => leitor.close(),
  };
}

const programa = new Command()
  .name("alinhavo")
  .description("Define e confere os requisitos mínimos de segurança de um app web.")
  .version(version);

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
    const conferenciasManuais = lerConferenciasManuais(process.cwd());
    gravarProjeto(process.cwd(), { versao, respostas, conferenciasManuais });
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
    const { respostas, conferenciasManuais } = lerOProjeto();
    const {
      situacoes,
      problemasNoCodigo,
      problemasDeAcesso,
      acessoNaoConferido,
      divergencias,
      codigoCorrigido,
    } = await conferirProjeto(process.cwd(), base, respostas, conferenciasManuais);

    const largura = Math.max(...situacoes.map(({ situacao }) => situacao.length)) + 2;
    const larguraId = Math.max(...situacoes.map(({ requisito }) => requisito.id.length));
    for (const { requisito, situacao } of situacoes) {
      console.log(
        `${`[${situacao}]`.padEnd(largura + 1)} ${requisito.id.padEnd(larguraId)}  ${requisito.titulo}`,
      );
    }

    if (divergencias.length > 0) {
      console.log(
        `\n${divergencias.length} resposta(s) da entrevista que o código contradiz. Com elas, a lista acima fica incompleta:\n`,
      );
      divergencias.forEach((d, i) => {
        console.log(`${i + 1}. ${d.textoDaPergunta}`);
        console.log(`   Resposta: ${d.respostaAtual}`);
        console.log(`   O código indica: ${d.respostaSugerida}`);
        for (const linha of trechosDaDivergencia(d)) console.log(`   ${linha}`);
        console.log(
          `   Com a correção, entram ${d.requisitosNovos.length} requisito(s): ${d.requisitosNovos.map((r) => r.id).join(", ")}.\n`,
        );
      });
      console.log(
        `Se o código estiver certo, atualize as respostas. As perguntas que passam a aparecer ficam sem resposta e contam como "Não sei" até você refazer a entrevista:\n   npx alinhavo init ${codigoCorrigido}\nSe o código estiver errado, tire dele o que não devia estar lá e rode a verificação de novo.`,
      );
      process.exitCode = 1;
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

    const faltaFazer = situacoes.filter(({ situacao }) => situacao === "falta fazer").length;
    if (faltaFazer > 0) {
      console.log(`\n${faltaFazer} requisito(s) marcados como falta fazer no roteiro guiado.`);
    }
    const restantes = situacoes.filter(({ situacao }) => situacao === "a conferir").length;
    if (restantes > 0) {
      console.log(
        `\n${restantes} requisito(s) ainda precisam ser conferidos à mão. Rode "npx alinhavo roteiro" para passar por eles.`,
      );
    }
  });

programa
  .command("roteiro")
  .description(
    "Passa pelos requisitos que dependem de conferência manual e guarda o que você marcar.",
  )
  .option("--tudo", "passa também pelos requisitos que já foram conferidos")
  .action(async (opcoes: { tudo?: boolean }) => {
    const projeto = lerOProjeto();
    const requisitos = gerarRequisitos(base, projeto.respostas).filter((r) =>
      dependeDeConferenciaManual(r.id),
    );
    const entrada = entradaDoTerminal();
    try {
      await percorrerRoteiro({
        requisitos,
        marcacoes: projeto.conferenciasManuais,
        pistas: pistasDeConferencia(lerArquivosDoProjeto(process.cwd())),
        tudo: opcoes.tudo ?? false,
        hoje: dataDeHoje(),
        perguntar: entrada.perguntar,
        escrever: (texto) => console.log(texto),
        salvar: (conferenciasManuais) =>
          gravarProjeto(process.cwd(), { ...projeto, conferenciasManuais }),
      });
    } finally {
      entrada.fechar();
    }
  });

programa
  .command("relatorio")
  .description(`Roda a verificação e grava o ${ARQUIVO_RELATORIO} com o resultado.`)
  .action(async () => {
    const { respostas, conferenciasManuais } = lerOProjeto();
    const conferencia = await conferirProjeto(process.cwd(), base, respostas, conferenciasManuais);
    writeFileSync(ARQUIVO_RELATORIO, gerarRelatorio(base, respostas, conferencia, new Date()));
    const contagem = contarSituacoes(conferencia);
    console.log(
      `Relatório gravado em ${ARQUIVO_RELATORIO}. Conferidos: ${contagem.conferido}. Conferidos à mão: ${contagem["conferido à mão"]}. Falharam: ${contagem.falhou}. Falta fazer: ${contagem["falta fazer"]}. Não conferidos: ${contagem["não conferido"]}. A conferir: ${contagem["a conferir"]}.`,
    );
  });

// Quem usa o comando não precisa ver pilha de erro, só o que deu errado.
try {
  await programa.parseAsync();
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : String(erro));
  process.exit(1);
}
