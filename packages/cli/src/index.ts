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
import { conferirProjeto, type Situacao } from "./conferencia.js";
import { pistasDeConferencia, trechosDaDivergencia } from "./divergencia/index.js";
import { gravarEntrega } from "./entrega.js";
import { COMANDOS, idiomaDaExecucao, OPCOES, traduzirArgumentos } from "./idioma.js";
import {
  ARQUIVO_RESPOSTAS,
  type ArquivoDoProjeto,
  type ConferenciasManuais,
  dataDeHoje,
  gravarProjeto,
  lerConferenciasManuais,
  lerIdioma,
  lerProjeto,
} from "./projeto.js";
import { contarSituacoes, gerarRelatorio } from "./relatorio.js";
import { percorrerRoteiro } from "./roteiro.js";
import { TEXTOS_DA_CLI } from "./textos/index.js";

const FORMATOS_COM_ARQUIVO = (Object.keys(FORMATOS) as Formato[]).filter(
  (formato) => "arquivo" in FORMATOS[formato],
);

const require = createRequire(import.meta.url);
const { version } = require("../package.json") as { version: string };

// Quem usa o comando não precisa ver pilha de erro, só o que deu errado.
function sairComErro(erro: unknown): never {
  console.error(erro instanceof Error ? erro.message : String(erro));
  process.exit(1);
}

const argumentos = process.argv.slice(2);
const idioma = (() => {
  try {
    return idiomaDaExecucao(argumentos, lerIdioma(process.cwd()));
  } catch (erro) {
    return sairComErro(erro);
  }
})();
const t = TEXTOS_DA_CLI[idioma];
const base = (
  idioma === "en" ? require("@alinhavo/regras/base.en.json") : require("@alinhavo/regras/base.json")
) as Base;

function lerOProjeto(): ArquivoDoProjeto & { conferenciasManuais: ConferenciasManuais } {
  const projeto = lerProjeto(process.cwd(), base);
  if (!projeto) {
    console.error(t.projeto.semRespostas(ARQUIVO_RESPOSTAS));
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
  .description(t.comandos.programa)
  .version(version)
  .option("--lang <pt|en>", t.comandos.idioma)
  .addHelpText("after", `\n${t.comandos.outroIdioma}`);

programa
  .command("init")
  .description(t.comandos.init)
  .argument(idioma === "en" ? "<code>" : "<codigo>", t.comandos.codigo)
  .option(
    `${OPCOES.formato[idioma]} <${idioma === "en" ? "format" : "formato"}>`,
    t.comandos.formato(FORMATOS_COM_ARQUIVO.join(", ")),
  )
  .action((codigo: string, opcoes: { formato?: string; format?: string }) => {
    const formato = opcoes.formato ?? opcoes.format;
    if (formato !== undefined && !Object.hasOwn(FORMATOS, formato)) {
      throw new Error(t.comandos.formatoDesconhecido(formato, FORMATOS_COM_ARQUIVO.join(", ")));
    }
    const { versao, respostas } = decodificarRespostas(codigo, idioma);
    validarRespostas(base, respostas);
    // As regras vão primeiro: se o arquivo delas não puder ser gravado, nada muda no projeto.
    const gravada = formato
      ? gravarEntrega(process.cwd(), gerarEntrega(base, respostas, formato as Formato), idioma)
      : undefined;
    const conferenciasManuais = lerConferenciasManuais(process.cwd());
    gravarProjeto(process.cwd(), { versao, idioma, respostas, conferenciasManuais });
    const total = gerarRequisitos(base, respostas).length;
    console.log(t.projeto.respostasSalvas(ARQUIVO_RESPOSTAS, total));
    if (gravada) console.log(t.entrega[gravada.resultado](gravada.arquivo));
    if (gravada?.outraLingua) console.log(t.entrega.outraLingua(gravada.outraLingua));
  });

programa
  .command(COMANDOS.verificar[idioma])
  .description(t.comandos.verificar)
  .option(OPCOES.estrito[idioma], t.comandos.estrito)
  .action(async (opcoes: { estrito?: boolean; strict?: boolean }) => {
    const { respostas, conferenciasManuais } = lerOProjeto();
    const {
      situacoes,
      problemasNoCodigo,
      problemasDeAcesso,
      acessoNaoConferido,
      divergencias,
      codigoCorrigido,
    } = await conferirProjeto(process.cwd(), base, respostas, conferenciasManuais);

    const largura = Math.max(...situacoes.map(({ situacao }) => t.situacao[situacao].length)) + 2;
    const larguraId = Math.max(...situacoes.map(({ requisito }) => requisito.id.length));
    for (const { requisito, situacao } of situacoes) {
      console.log(
        `${`[${t.situacao[situacao]}]`.padEnd(largura + 1)} ${requisito.id.padEnd(larguraId)}  ${requisito.titulo}`,
      );
    }

    if (divergencias.length > 0) {
      console.log(`\n${t.verificar.divergencias(divergencias.length)}\n`);
      divergencias.forEach((d, i) => {
        console.log(`${i + 1}. ${d.textoDaPergunta}`);
        console.log(`   ${t.verificar.resposta(d.respostaAtual)}`);
        console.log(`   ${t.verificar.codigoIndica(d.respostaSugerida)}`);
        for (const linha of trechosDaDivergencia(d, t)) console.log(`   ${linha}`);
        const novos = d.requisitosNovos.map((r) => r.id).join(", ");
        console.log(`   ${t.verificar.entram(d.requisitosNovos.length, novos)}\n`);
      });
      console.log(t.verificar.comoCorrigir(codigoCorrigido ?? ""));
      process.exitCode = 1;
    }

    if (problemasNoCodigo.length > 0) {
      console.log(`\n${t.verificar.problemasNoCodigo(problemasNoCodigo.length)}\n`);
      problemasNoCodigo.forEach((problema, i) => {
        const onde = problema.linha ? `${problema.arquivo}:${problema.linha}` : problema.arquivo;
        console.log(`${i + 1}. [${problema.requisito}] ${onde}`);
        console.log(`   ${problema.mensagem}`);
        console.log(`   ${t.verificar.pedido}\n   ${problema.pedidoDeCorrecao}\n`);
      });
      process.exitCode = 1;
    }

    if (acessoNaoConferido) {
      console.log(`\n${t.verificar.acessoNaoConferido(acessoNaoConferido)}`);
      // No CI, banco que não subiu não pode virar um check verde.
      if (opcoes.estrito || opcoes.strict) process.exitCode = 1;
    }

    if (problemasDeAcesso.length > 0) {
      console.log(`\n${t.verificar.problemasDeAcesso(problemasDeAcesso.length)}\n`);
      problemasDeAcesso.forEach((problema, i) => {
        console.log(`${i + 1}. ${problema.mensagem}`);
        console.log(`   ${t.verificar.pedido}\n   ${problema.pedidoDeCorrecao}\n`);
      });
      process.exitCode = 1;
    }

    const quantos = (qual: Situacao) =>
      situacoes.filter(({ situacao }) => situacao === qual).length;
    const faltaFazer = quantos("falta fazer");
    if (faltaFazer > 0) console.log(`\n${t.verificar.faltaFazer(faltaFazer)}`);
    const restantes = quantos("a conferir");
    if (restantes > 0) console.log(`\n${t.verificar.aConferir(restantes)}`);
  });

programa
  .command(COMANDOS.roteiro[idioma])
  .description(t.comandos.roteiro)
  .option(OPCOES.tudo[idioma], t.comandos.tudo)
  .action(async (opcoes: { tudo?: boolean; all?: boolean }) => {
    const projeto = lerOProjeto();
    const requisitos = gerarRequisitos(base, projeto.respostas).filter((r) =>
      dependeDeConferenciaManual(r.id),
    );
    const entrada = entradaDoTerminal();
    try {
      await percorrerRoteiro({
        requisitos,
        marcacoes: projeto.conferenciasManuais,
        pistas: pistasDeConferencia(lerArquivosDoProjeto(process.cwd()), t),
        tudo: opcoes.tudo ?? opcoes.all ?? false,
        textos: t,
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
  .command(COMANDOS.relatorio[idioma])
  .description(t.comandos.relatorio(t.arquivoDoRelatorio))
  .action(async () => {
    const { respostas, conferenciasManuais } = lerOProjeto();
    const conferencia = await conferirProjeto(process.cwd(), base, respostas, conferenciasManuais);
    writeFileSync(t.arquivoDoRelatorio, gerarRelatorio(base, respostas, conferencia, new Date()));
    console.log(t.relatorio.gravado(t.arquivoDoRelatorio, contarSituacoes(conferencia)));
  });

try {
  await programa.parseAsync(traduzirArgumentos(argumentos, idioma), { from: "user" });
} catch (erro) {
  sairComErro(erro);
}
