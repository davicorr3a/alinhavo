import type { Formato, Nivel } from "@alinhavo/motor";
import type { ReactNode } from "react";

const mono = (texto: string) => <code className="mono">{texto}</code>;
const quantas = (n: number, uma: string, varias: string) => `${n} ${n === 1 ? uma : varias}`;

/**
 * Tudo o que o site escreve em português. O `en.tsx` tem o mesmo tipo, então um
 * texto novo só em uma das línguas não passa no typecheck.
 */
export const pt = {
  descricao:
    "Antes de pedir o app para a IA, descubra as regras de segurança que ele precisa ter. Depois, confira se ele cumpre.",
  titulos: {
    ferramenta: "Ferramenta",
    entrevista: "Entrevista",
    resumo: "Respostas",
    regras: "Regras",
    entrega: "Entrega",
    roteiro: "Roteiro guiado",
    conferir: "Verificação",
  },

  cabecalho: {
    navegacao: "Principal",
    como: "Como funciona",
    conferir: "Verificação",
    privacidade: "Privacidade",
    codigo: "Código aberto",
    privado: "Suas respostas ficam só neste navegador",
  },
  rodape: {
    licenca:
      "Código aberto, licença MIT. As regras derivam do OWASP ASVS 5.0 e seguem a licença CC BY-SA 4.0.",
    codigo: "Código no GitHub",
  },
  /** Escrito na própria língua, porque aparece na página da outra. */
  nomeDaLingua: "Português",
  convite: "Esta página também existe em português.",

  nivel: {
    critico: {
      nome: "Críticas",
      singular: "Crítica",
      explicacao: "Se faltar, qualquer pessoa pode ver ou mudar dados que não são dela.",
    },
    importante: {
      nome: "Importantes",
      singular: "Importante",
      explicacao: "Fecham caminhos comuns de ataque e cumprem a LGPD.",
    },
    basico: {
      nome: "Básicas",
      singular: "Básica",
      explicacao:
        "Cuidados simples que evitam problemas comuns e ajudam a reagir quando algo dá errado.",
    },
  } satisfies Record<Nivel, { nome: string; singular: string; explicacao: string }>,

  geral: {
    naoSei: "Não sei",
    comecar: "Começar a entrevista",
    voltar: "Voltar",
    verRegras: "Ver as regras",
    revisar: "Revisar as respostas",
    abrirRoteiro: "Abrir o roteiro guiado",
    copiado: "Copiado",
    baixar: (arquivo: string) => `Baixar ${arquivo}`,
    regrasDoApp: "Regras do seu app",
    fontes: "Fontes:",
    voceConfere: "Você confere com o roteiro",
    confereSozinha: "A verificação confere sozinha",
  },

  erros: {
    outraVersao: (doLink: string, atual: string) =>
      `As respostas deste link são da versão ${doLink} das perguntas, e a atual é a ${atual}. Responda a entrevista de novo para ter as regras atualizadas.`,
    ilegivel: "Não consegui ler as respostas deste link.",
  },

  semRespostas: {
    tituloDoErro: "Não deu para ler as respostas",
    titulo: "Ainda não há respostas",
    texto:
      "As respostas da entrevista ficam no endereço da página. Este endereço não tem nenhuma, então comece pela entrevista ou abra o link que você salvou.",
  },

  naoEncontrada: {
    titulo: "Esta página não existe",
    texto: "O endereço pode ter sido digitado errado ou a página pode ter mudado de lugar.",
    inicio: "Ir para o início",
  },

  inicio: {
    chapeu: "Para quem constrói apps com Lovable, Bolt, Cursor ou Claude Code",
    titulo: "Antes de pedir o app para a IA, descubra as regras de segurança que ele precisa ter.",
    intro: (perguntas: number) =>
      `Depois, confira se ele cumpre. São ${perguntas} perguntas sobre o seu negócio, sem termo técnico, que viram regras no formato que a sua ferramenta lê.`,
    verComo: "Ver como funciona",
    semConta: "Sem conta e sem cadastro. Suas respostas não saem do navegador.",
    exemploDeRegras: "Exemplo de regras",
    regras: (n: number) => `${n} regras`,
    exemplo: "Exemplo: uma barbearia com agendamento online.",
    como: "Como funciona",
    passos: [
      {
        titulo: "Responda",
        texto:
          'Uma pergunta por tela, sobre quem usa o app e o que ele guarda. Toda pergunta aceita "Não sei", e na dúvida a regra entra.',
      },
      {
        titulo: "Leve para a sua ferramenta",
        texto:
          "As regras saem no formato que a ferramenta lê: o Knowledge do Lovable, as instruções do Bolt, as regras do Cursor, o CLAUDE.md ou o AGENTS.md.",
      },
      {
        titulo: "Confira",
        texto:
          "No terminal ou no GitHub, a verificação testa as regras de acesso do banco e procura chaves expostas. Cada falha traz um pedido pronto para colar na IA.",
      },
    ],
    privacidade: {
      titulo: "Onde ficam suas respostas",
      texto:
        "As respostas descrevem onde o seu app pode ser frágil, então não vão para servidor nenhum. Não existe conta, banco de dados nem cookie de rastreamento. Elas ficam no endereço da página, depois do #, e só saem do seu computador se você mandar o link para alguém.",
    },
    naoPromete: {
      titulo: "O que o Alinhavo não promete",
      texto:
        "Ele não diz que o seu app está seguro. Ele define requisitos mínimos e mostra, um por um, o que foi conferido de forma automática, o que você conferiu à mão e o que ainda falta conferir.",
    },
    nome: {
      titulo: "Por que alinhavo",
      texto:
        "Alinhavo é o ponto provisório da costura, que marca por onde a costura definitiva vai passar. A entrevista marca as regras antes de construir. A verificação confere se a costura seguiu a marcação.",
    },
  },

  ferramenta: {
    titulo: "Onde você está construindo o app?",
    intro:
      "Isso só muda o formato da entrega no final. As perguntas são as mesmas para todo mundo.",
    legenda: "Ferramenta",
    descricao: {
      lovable: "As regras vão para o Knowledge do projeto.",
      bolt: "As regras vão para as instruções do projeto.",
      cursor: "As regras vão para a pasta .cursor/rules.",
      claude: "As regras vão para o CLAUDE.md.",
      agents: "Qualquer ferramenta que leia o AGENTS.md.",
    },
    outroAgente: "Outro agente",
    naoEscolhi: "Ainda não escolhi",
    noFinal: "Você escolhe o formato no final.",
    banco: "E o banco de dados?",
    bancoTexto:
      "O Lovable e o Bolt costumam usar o Supabase. Se não souber, siga em frente: dá para mudar depois.",
    bancoLegenda: "Banco de dados",
    firebase:
      "Com o Firebase, a verificação automática por enquanto confere as regras de acesso pelo texto delas. Os testes de acesso rodando no banco existem só para o Supabase.",
    seguir: "Ir para as perguntas",
  },

  entrevista: {
    todas: "Todas as perguntas respondidas",
    pergunta: (n: number, total: number) => `Pergunta ${n} de ${total}`,
    porque: "Por que essa pergunta importa",
    naDuvida: 'Na dúvida, escolha "Não sei". A regra entra e você confere depois.',
    pronto: (n: number) => `Pronto. Seu app tem ${n} regras.`,
    resumo: (c: Record<Nivel, number>) =>
      `${quantas(c.critico, "crítica", "críticas")}, ${quantas(c.importante, "importante", "importantes")} e ${quantas(c.basico, "básica", "básicas")}.`,
    antes: "Antes de levar para a sua ferramenta, dá para revisar as respostas.",
    ultima: "Voltar à última pergunta",
    deNovo: "Começar de novo",
    exemplo: "Preencher com o exemplo da barbearia",
    novas: (n: number) => `+${quantas(n, "regra", "regras")} com essa resposta`,
    pendentes: (n: number) =>
      n > 0
        ? `${quantas(n, "regra ainda depende", "regras ainda dependem")} das próximas respostas.`
        : "Nenhuma regra depende de outra resposta.",
  },

  resumo: {
    titulo: "Confira suas respostas",
    intro: "Mudar uma resposta pode tirar ou trazer regras. As outras respostas ficam como estão.",
    mudar: "Mudar",
    regras: "regras para o seu app",
    porNivel: (nivel: Nivel, n: number) =>
      `${n} ${{ critico: "críticas", importante: "importantes", basico: "básicas" }[nivel]}`,
    guarde: "Guarde este link",
    guardeTexto:
      "O endereço desta página tem as suas respostas e mais nada. Salve para voltar depois ou mande para quem vai construir o app com você.",
    copiar: "Copiar link",
  },

  regras: {
    titulo: (n: number) => `As ${n} regras do seu app`,
    intro:
      'Cada regra vem do OWASP ASVS, o padrão de requisitos de segurança para aplicações web, ou da LGPD. Na dúvida, mais cuidado: toda resposta "Não sei" manteve a regra.',
    levar: (ferramenta?: string) => `Levar para ${ferramenta ?? "a sua ferramenta"}`,
    contagem: (automaticas: number, outras: number) =>
      `A verificação confere sozinha ${automaticas} delas. As outras ${outras} você confere com o roteiro guiado, e algumas também passam por checagens automáticas que podem achar um problema, mas não bastam para dar a regra como cumprida.`,
  },

  entrega: {
    titulo: (ferramenta: string) => `Leve as regras para ${ferramenta}`,
    intro:
      "O texto abaixo é escrito para a IA, não para você. Colado no lugar certo, ele vale para todo pedido que você fizer no projeto, sem precisar repetir.",
    legenda: "Formato",
    passos: (formato: Formato, arquivo?: string): ReactNode[] => {
      switch (formato) {
        case "lovable":
          return [
            "Abra o projeto no Lovable e entre nas configurações do projeto.",
            "Em Knowledge, cole o texto abaixo e salve.",
            "Peça o app normalmente. O Lovable passa a seguir as regras em cada mudança.",
          ];
        case "bolt":
          return [
            "Abra o projeto no Bolt e entre nas configurações do projeto.",
            "Nas instruções do projeto, cole o texto abaixo e salve.",
            "Peça o app normalmente. O Bolt passa a seguir as regras em cada mudança.",
          ];
        default:
          return [
            <>
              Na pasta do projeto, rode o comando abaixo. Ele grava as respostas no seguranca.json e
              as regras em {mono(arquivo ?? "")}, sem apagar o que já estiver no arquivo.
            </>,
            <>Se preferir, baixe o texto abaixo e salve em {mono(arquivo ?? "")}.</>,
            "Peça o app normalmente. A ferramenta lê o arquivo em cada pedido.",
          ];
      }
    },
    opcaoDoFormato: "--formato",
    copiarComando: "Copiar comando",
    textoParaColar: "Texto para colar",
    barra: (nome: string, n: number) => `${nome}, ${n} regras`,
    copiarTexto: "Copiar texto",
    arquivoParaBaixar: (formato: Formato) => `regras-${formato}.md`,
    depois: "Para conferir depois",
    mesmoComando:
      "O mesmo comando dos passos grava as respostas no arquivo seguranca.json, que é o que a verificação lê.",
    outroComando:
      "Quando o código estiver no GitHub ou no seu computador, rode este comando na pasta do projeto. Ele grava as respostas no arquivo seguranca.json, que é o que a verificação lê.",
    comoFunciona: "Como funciona a verificação",
    jaExiste: "O app já existe?",
    jaExisteTexto:
      "Cole o texto do mesmo jeito e peça para a IA revisar o que já foi feito contra as regras críticas, uma de cada vez.",
    construido: "Depois de construir",
    construidoTexto:
      "Parte das regras você confere olhando a configuração ou usando o app. O roteiro guiado diz o que olhar em cada uma.",
  },

  roteiro: {
    titulo: "Roteiro guiado",
    intro:
      'Estas regras dependem de olhar a configuração ou usar o app. Para cada uma, o roteiro diz o que olhar. Se faltar alguma coisa, marque "Falta fazer" e cole o pedido na sua ferramenta. Suas marcações ficam só no endereço desta página.',
    respondidas: (n: number, total: number) => `${n} de ${total} respondidas`,
    faltando: (n: number) => quantas(n, "falta fazer", "faltam fazer"),
    oQueOlhar: "O que olhar",
    situacao: (id: string) => `Situação de ${id}`,
    conferi: "Conferi",
    falta: "Falta fazer",
    pedido: "Pedido para colar na IA",
    copiarPedido: "Copiar pedido",
    noTerminal: (
      <>
        As regras que a verificação automática confere sozinha não entram aqui. Elas aparecem no
        resultado do terminal ou da GitHub Action. No terminal, o mesmo roteiro roda com{" "}
        {mono("npx alinhavo roteiro")} e guarda as marcações no seguranca.json.
      </>
    ) as ReactNode,
    voltar: "Voltar às regras",
  },

  conferir: {
    titulo: "Confira se o app cumpre as regras",
    intro:
      "A verificação roda no seu projeto, não num servidor nosso. Ela confere sozinha o que dá para conferir, mostra cada problema com um pedido pronto para colar na IA e lista o que ainda depende de você.",
    terminal: "No terminal",
    ondeRodar: "Na pasta do projeto, com o Node instalado",
    situacao: { conferido: "[conferido", falhou: "[falhou]", aConferir: "[a conferir]" },
    saida: `$ npx alinhavo verificar
[conferido]     AC-01    Cada pessoa só vê e altera os próprios registros
[conferido]     AC-02    As permissões são checadas no servidor, não só na tela
[falhou]        AC-03    Toda tabela do banco tem regra de acesso ligada
[a conferir]    AC-04    Quem não entrou não lê nem grava os dados de quem tem conta
[conferido]     SEG-01   Nenhuma chave secreta fica exposta no navegador ou no repositório
[a conferir]    AUT-01   Tentativas de entrar com senha errada têm limite
[a conferir]    AUT-02   Senhas têm pelo menos 8 caracteres e não podem ser senhas vazadas
...

1 problema(s) no código:

1. [AC-03] supabase/migrations/20261127000000_agendamentos.sql:42
   A tabela public.lembretes é criada aqui e nenhuma migração liga a Row Level Security nela.
   Pedido para colar na IA:
   A tabela public.lembretes, criada em supabase/migrations/20261127000000_agendamentos.sql,
   está sem Row Level Security, e com a chave pública do app qualquer pessoa consegue ler e
   apagar o que está nela. Crie uma migração nova (não edite as que já rodaram) com "alter
   table public.lembretes enable row level security;" e com políticas que liberem só o que
   cada tipo de visitante precisa. Uma tabela sem política nenhuma fica fechada, o que é
   melhor do que aberta.

13 requisito(s) ainda precisam ser conferidos à mão. Rode "npx alinhavo roteiro" para passar por eles.`,
    oQueFaz: (
      <>
        A verificação lê o código atrás de chaves secretas expostas, tabelas sem Row Level Security,
        colunas que guardam número de cartão, regras abertas do Firebase e respostas da entrevista
        que o código contradiz. Em projetos Supabase, ela também roda os testes de acesso no banco
        local ({mono("supabase start")}, que usa o Docker) e confere se eles falham quando a regra
        de acesso é removida. Sem o banco, essas regras aparecem como "não conferido", e o resto
        roda do mesmo jeito.
      </>
    ) as ReactNode,
    github: "No GitHub",
    githubTexto: (
      <>
        A cada mudança no repositório, a GitHub Action sobe o banco, roda a mesma verificação e
        marca o commit com um check vermelho quando algo falha. Crie o arquivo{" "}
        {mono(".github/workflows/alinhavo.yml")}:
      </>
    ) as ReactNode,
    job: "verificar",
    sozinho: "O que não dá para conferir sozinho",
    sozinhoTexto: (
      <>
        Parte das regras depende de olhar a configuração ou usar o app, como o limite de tentativas
        de login ou a página de privacidade. Para essas, o roteiro guiado diz o que olhar, regra por
        regra, aqui no site ou com {mono("npx alinhavo roteiro")} no terminal.
      </>
    ) as ReactNode,
    relatorio: (
      <>
        Com {mono("npx alinhavo relatorio")}, o resultado vai para o arquivo SEGURANCA.md: o que foi
        conferido, o que falhou e o que falta conferir. Ele nunca diz que o app está seguro.
      </>
    ) as ReactNode,
  },
};

export type Textos = typeof pt;
