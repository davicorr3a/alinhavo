import { type ArquivoDoProjeto, linhaDe } from "./arquivos.js";
import type { ProblemaDeCodigo } from "./problema.js";

const PASTAS_DE_MIGRACAO = [
  /^supabase\/migrations\/[^/]+\.sql$/,
  /^drizzle\/(?:migrations\/)?[^/]+\.sql$/,
  /^supabase\/schemas\/.+\.sql$/,
];

/**
 * Troca comentários e o conteúdo de textos entre aspas simples ou $$ por
 * espaços, mantendo o tamanho e as quebras de linha. Assim um "create table"
 * dentro do corpo de uma função não conta, e os índices continuam apontando
 * para a linha certa do arquivo original.
 */
export function apagarComentariosETextos(sql: string): string {
  const saida = sql.split("");
  const apagar = (de: number, ate: number) => {
    for (let k = de; k < ate && k < saida.length; k++) if (saida[k] !== "\n") saida[k] = " ";
  };
  let i = 0;
  while (i < sql.length) {
    const resto = sql.slice(i, i + 2);
    if (resto === "--") {
      const fim = sql.indexOf("\n", i);
      const ate = fim < 0 ? sql.length : fim;
      apagar(i, ate);
      i = ate;
    } else if (resto === "/*") {
      const fim = sql.indexOf("*/", i + 2);
      const ate = fim < 0 ? sql.length : fim + 2;
      apagar(i, ate);
      i = ate;
    } else if (sql[i] === "'") {
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === "'" && sql[j + 1] === "'") j += 2;
        else if (sql[j] === "'") break;
        else j++;
      }
      apagar(i + 1, j);
      i = j + 1;
    } else if (sql[i] === '"') {
      const fim = sql.indexOf('"', i + 1);
      i = fim < 0 ? sql.length : fim + 1;
    } else if (sql[i] === "$") {
      const marca = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i))?.[0];
      if (!marca || /\w/.test(sql[i - 1] ?? "")) {
        i++;
        continue;
      }
      const fim = sql.indexOf(marca, i + marca.length);
      const ate = fim < 0 ? sql.length : fim;
      apagar(i + marca.length, ate);
      i = ate + marca.length;
    } else {
      i++;
    }
  }
  return saida.join("");
}

const IDENTIFICADOR = String.raw`(?:"[^"]+"|[A-Za-z_][\w$]*)`;
const NOME = String.raw`${IDENTIFICADOR}(?:\s*\.\s*${IDENTIFICADOR})?`;

const CRIAR = new RegExp(
  String.raw`^create\s+(?:(?:global|local)\s+)?(temp\s+|temporary\s+|unlogged\s+)?table\s+(?:if\s+not\s+exists\s+)?(${NOME})`,
  "i",
);
const ALTERAR = new RegExp(
  String.raw`^alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?(${NOME})\s+([\s\S]*)$`,
  "i",
);
const APAGAR = /^drop\s+table\s+(?:if\s+exists\s+)?([\s\S]+?)(?:\s+(?:cascade|restrict))?\s*$/i;

function normalizar(identificador: string): string {
  const limpo = identificador.trim();
  return limpo.startsWith('"') ? limpo.slice(1, -1) : limpo.toLowerCase();
}

/** "public.Clientes" vira "public.clientes"; sem esquema, vale o public. */
function nomeCompleto(nome: string): string {
  const partes = nome.match(new RegExp(IDENTIFICADOR, "g")) ?? [];
  const [esquema, tabela] = partes.length > 1 ? partes : ["public", partes[0] ?? ""];
  return `${normalizar(esquema ?? "")}.${normalizar(tabela ?? "")}`;
}

interface TabelaCriada {
  nome: string;
  arquivo: string;
  linha: number;
  rls: boolean;
}

export function lerMigracoes(arquivos: ArquivoDoProjeto[]): ArquivoDoProjeto[] {
  return PASTAS_DE_MIGRACAO.flatMap((pasta) =>
    arquivos
      .filter((a) => pasta.test(a.caminho))
      .sort((a, b) => a.caminho.localeCompare(b.caminho)),
  );
}

/**
 * Segue as migrações na ordem em que rodam e devolve as tabelas do esquema
 * public que terminam sem Row Level Security. Não é um parser de SQL: entende
 * create, alter e drop table, que é onde a Row Level Security liga e desliga.
 */
export function tabelasSemRls(arquivos: ArquivoDoProjeto[]): TabelaCriada[] {
  const tabelas = new Map<string, TabelaCriada>();

  for (const migracao of lerMigracoes(arquivos)) {
    const limpo = apagarComentariosETextos(migracao.texto);
    let inicio = 0;
    for (const trecho of limpo.split(";")) {
      const deslocamento = trecho.length - trecho.trimStart().length;
      const comando = trecho.trim();
      const posicao = inicio + deslocamento;
      inicio += trecho.length + 1;

      const criar = CRIAR.exec(comando);
      if (criar) {
        if (/^temp/i.test(criar[1]?.trim() ?? "")) continue;
        const nome = nomeCompleto(criar[2] ?? "");
        if (!tabelas.has(nome)) {
          tabelas.set(nome, {
            nome,
            arquivo: migracao.caminho,
            linha: linhaDe(migracao.texto, posicao),
            rls: false,
          });
        }
        continue;
      }

      const alterar = ALTERAR.exec(comando);
      if (alterar) {
        const nome = nomeCompleto(alterar[1] ?? "");
        const tabela = tabelas.get(nome);
        if (!tabela) continue;
        const acoes = alterar[2] ?? "";
        if (/\benable\s+row\s+level\s+security\b/i.test(acoes)) tabela.rls = true;
        if (/\bdisable\s+row\s+level\s+security\b/i.test(acoes)) tabela.rls = false;
        const novoNome = new RegExp(String.raw`\brename\s+to\s+(${IDENTIFICADOR})`, "i").exec(
          acoes,
        )?.[1];
        const novoEsquema = new RegExp(String.raw`\bset\s+schema\s+(${IDENTIFICADOR})`, "i").exec(
          acoes,
        )?.[1];
        if (novoNome || novoEsquema) {
          const [esquema = "public", atual = ""] = nome.split(".");
          const destino = `${novoEsquema ? normalizar(novoEsquema) : esquema}.${novoNome ? normalizar(novoNome) : atual}`;
          tabelas.delete(nome);
          tabelas.set(destino, { ...tabela, nome: destino });
        }
        continue;
      }

      const apagar = APAGAR.exec(comando);
      if (apagar) {
        for (const nome of (apagar[1] ?? "").split(",")) tabelas.delete(nomeCompleto(nome));
      }
    }
  }

  return [...tabelas.values()].filter((t) => t.nome.startsWith("public.") && !t.rls);
}

/** AC-03, pela leitura das migrações. Funciona sem o banco no ar. */
export function conferirRlsNasMigracoes(arquivos: ArquivoDoProjeto[]): ProblemaDeCodigo[] {
  return tabelasSemRls(arquivos).map((tabela) => ({
    requisito: "AC-03",
    arquivo: tabela.arquivo,
    linha: tabela.linha,
    mensagem: `A tabela ${tabela.nome} é criada aqui e nenhuma migração liga a Row Level Security nela.`,
    pedidoDeCorrecao: `A tabela ${tabela.nome}, criada em ${tabela.arquivo}, está sem Row Level Security, e com a chave pública do app qualquer pessoa consegue ler e apagar o que está nela. Crie uma migração nova (não edite as que já rodaram) com "alter table ${tabela.nome} enable row level security;" e com políticas que liberem só o que cada tipo de visitante precisa. Uma tabela sem política nenhuma fica fechada, o que é melhor do que aberta.`,
  }));
}
