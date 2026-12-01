export interface Comando {
  /** O texto do comando, com o ponto e vírgula final quando houver. */
  texto: string;
  /** O conteúdo de cada texto entre aspas simples ou $$ do comando. */
  literais: string[];
}

const INICIO_DOLAR = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/;

/**
 * Separa um arquivo SQL em comandos. Não é um parser de SQL: só sabe onde um
 * ponto e vírgula está fora de aspas, de $$ e de comentários, que é o bastante
 * para achar o comando de cada asserção de um teste pgTAP.
 */
export function separarComandos(sql: string): Comando[] {
  const comandos: Comando[] = [];
  let inicio = 0;
  let literais: string[] = [];
  let i = 0;

  const fechar = (fim: number) => {
    const texto = sql.slice(inicio, fim).trim();
    if (texto && texto !== ";") comandos.push({ texto, literais });
    inicio = fim;
    literais = [];
  };

  while (i < sql.length) {
    const c = sql[i];
    const proximo = sql[i + 1];

    if (c === "-" && proximo === "-") {
      const fim = sql.indexOf("\n", i);
      i = fim < 0 ? sql.length : fim + 1;
    } else if (c === "/" && proximo === "*") {
      let profundidade = 1;
      i += 2;
      while (i < sql.length && profundidade > 0) {
        const par = sql.slice(i, i + 2);
        if (par === "/*" || par === "*/") {
          profundidade += par === "/*" ? 1 : -1;
          i += 2;
        } else {
          i++;
        }
      }
    } else if (c === "'") {
      const comEscape = /[eE]/.test(sql[i - 1] ?? "") && !/\w/.test(sql[i - 2] ?? "");
      let valor = "";
      i++;
      while (i < sql.length) {
        if (comEscape && sql[i] === "\\") {
          valor += sql[i + 1] ?? "";
          i += 2;
        } else if (sql[i] === "'" && sql[i + 1] === "'") {
          valor += "'";
          i += 2;
        } else if (sql[i] === "'") {
          i++;
          break;
        } else {
          valor += sql[i++];
        }
      }
      literais.push(valor);
    } else if (c === '"') {
      const fim = sql.indexOf('"', i + 1);
      i = fim < 0 ? sql.length : fim + 1;
    } else if (c === "$" && !/\w/.test(sql[i - 1] ?? "") && INICIO_DOLAR.test(sql.slice(i))) {
      const marca = INICIO_DOLAR.exec(sql.slice(i))?.[0] ?? "$$";
      const fim = sql.indexOf(marca, i + marca.length);
      literais.push(sql.slice(i + marca.length, fim < 0 ? sql.length : fim));
      i = fim < 0 ? sql.length : fim + marca.length;
    } else if (c === ";") {
      fechar(++i);
    } else {
      i++;
    }
  }
  fechar(sql.length);
  return comandos;
}
