import { codificarRespostas } from "./codificacao.js";
import { IDIOMA_PADRAO, type Idioma, TEXTOS } from "./idioma.js";
import { gerarRequisitos, perguntaVisivel } from "./requisitos.js";
import { type Base, NAO_SEI, type Nivel, type Requisito, type Respostas } from "./tipos.js";

/**
 * Onde cada ferramenta lê as regras. Lovable e Bolt recebem o texto colado nas
 * configurações do projeto; as outras leem um arquivo e têm terminal, então o
 * texto também diz como rodar a verificação.
 */
export const FORMATOS = {
  lovable: { nome: "Lovable", terminal: false },
  bolt: { nome: "Bolt", terminal: false },
  agents: { nome: "AGENTS.md", arquivo: "AGENTS.md", terminal: true },
  claude: { nome: "Claude Code", arquivo: "CLAUDE.md", terminal: true },
  cursor: { nome: "Cursor", arquivo: ".cursor/rules/alinhavo.mdc", terminal: true },
  skill: {
    nome: "Skill",
    arquivo: ".claude/skills/regras-de-seguranca/SKILL.md",
    terminal: true,
  },
} as const satisfies Record<string, { nome: string; arquivo?: string; terminal: boolean }>;

export type Formato = keyof typeof FORMATOS;

export interface Entrega {
  formato: Formato;
  /** O caminho do arquivo no projeto. Sem ele, o texto é colado na ferramenta. */
  arquivo?: string;
  texto: string;
}

const NIVEIS: readonly Nivel[] = ["critico", "importante", "basico"];

/**
 * O caminho do arquivo que a ferramenta lê, ou undefined para as que recebem o
 * texto colado. A pasta da skill leva o nome dela, que muda com o idioma.
 */
export function arquivoDaEntrega(
  formato: Formato,
  idioma: Idioma = IDIOMA_PADRAO,
): string | undefined {
  if (formato === "skill" && idioma === "en") return ".claude/skills/security-rules/SKILL.md";
  const destino = FORMATOS[formato];
  return "arquivo" in destino ? destino.arquivo : undefined;
}

/**
 * Preenche um modelo. `{{nome}}` vira o valor; `{{#nome}}...{{/nome}}` fica só
 * quando o valor é verdadeiro. Um nome que não existe é erro, para um modelo
 * com erro de digitação não sair com um buraco no meio.
 */
export function preencherModelo(modelo: string, valores: Record<string, string | boolean>): string {
  const comBlocos = modelo.replace(
    /\{\{#(\w+)\}\}\r?\n?([\s\S]*?)\{\{\/\1\}\}\r?\n?/g,
    (_, nome: string, conteudo: string) => {
      if (!(nome in valores)) throw new Error(`O modelo usa o bloco "${nome}", que não existe.`);
      return valores[nome] ? conteudo : "";
    },
  );
  return comBlocos.replace(/\{\{(\w+)\}\}/g, (_, nome: string) => {
    const valor = valores[nome];
    if (typeof valor !== "string") throw new Error(`O modelo usa "{{${nome}}}", que não existe.`);
    return valor;
  });
}

function comPonto(texto: string): string {
  return /[.?!:]$/.test(texto) ? texto : `${texto}.`;
}

/**
 * As perguntas que a pessoa viu, com o texto da resposta. As escondidas pela
 * ramificação ficam de fora, porque não se aplicam.
 */
export function descreverRespostas(
  base: Base,
  respostas: Respostas,
): { pergunta: string; resposta: string }[] {
  const textos = TEXTOS[base.idioma ?? IDIOMA_PADRAO];
  return base.perguntas
    .filter((p) => perguntaVisivel(base, p.id, respostas))
    .map((p) => {
      const resposta = respostas[p.id];
      const texto =
        resposta === undefined
          ? textos.semResposta
          : resposta === NAO_SEI
            ? textos.naoSei
            : (p.opcoes.find((o) => o.id === resposta)?.texto ?? resposta);
      return { pergunta: p.texto, resposta: comPonto(texto) };
    });
}

function perfil(base: Base, respostas: Respostas): string {
  return descreverRespostas(base, respostas)
    .map(({ pergunta, resposta }) => `- ${pergunta} ${resposta}`)
    .join("\n");
}

function listaDeRegras(requisitos: Requisito[], idioma: Idioma): string {
  return NIVEIS.map((nivel) => {
    const doNivel = requisitos.filter((r) => r.nivel === nivel);
    if (doNivel.length === 0) return "";
    const itens = doNivel.map((r) => `### ${r.id}. ${r.titulo}\n\n${r.pedidoDeCorrecao}`);
    return `## ${TEXTOS[idioma].titulos[nivel]}\n\n${itens.join("\n\n")}\n`;
  })
    .filter(Boolean)
    .join("\n");
}

/** O texto que a ferramenta de IA recebe, no formato que ela lê. */
export function gerarEntrega(base: Base, respostas: Respostas, formato: Formato): Entrega {
  const idioma = base.idioma ?? IDIOMA_PADRAO;
  const corpo = base.modelos?.corpo;
  const envoltorio = base.modelos?.[formato];
  if (corpo === undefined || envoltorio === undefined) {
    throw new Error(`A base não tem o modelo de entrega "${formato}".`);
  }
  const requisitos = gerarRequisitos(base, respostas);
  const destino = FORMATOS[formato];
  const valores = {
    perfil: perfil(base, respostas),
    regras: listaDeRegras(requisitos, idioma),
    // A seção de testes só faz sentido quando alguma regra de acesso depende
    // das respostas (contas, papéis, formulário aberto). A Row Level Security
    // ligada vale para todo app e não pede teste escrito pela IA.
    testes_de_acesso: requisitos.some(
      (r) => r.verificacao.camada === "testes-de-acesso" && (r.quando?.length ?? 0) > 0,
    ),
    terminal: destino.terminal,
    codigo: codificarRespostas(base.versao, respostas, idioma),
  };
  const texto = preencherModelo(envoltorio, { corpo: preencherModelo(corpo, valores) })
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
  const arquivo = arquivoDaEntrega(formato, idioma);
  return {
    formato,
    ...(arquivo && { arquivo }),
    texto: `${texto}\n`,
  };
}
