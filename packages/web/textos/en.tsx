import type { Textos } from "./pt";

const mono = (texto: string) => <code className="mono">{texto}</code>;
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export const en: Textos = {
  descricao:
    "Before you ask AI to build your app, find out which security rules it needs. Then check whether it follows them.",
  titulos: {
    ferramenta: "Tool",
    entrevista: "Interview",
    resumo: "Answers",
    regras: "Rules",
    entrega: "Take the rules",
    roteiro: "Guided review",
    conferir: "Checking",
  },

  cabecalho: {
    navegacao: "Main",
    como: "How it works",
    conferir: "Checking",
    privacidade: "Privacy",
    codigo: "Open source",
    privado: "Your answers stay in this browser",
  },
  rodape: {
    licenca:
      "Open source, MIT license. The rules derive from OWASP ASVS 5.0 and are under the CC BY-SA 4.0 license.",
    codigo: "Code on GitHub",
  },
  nomeDaLingua: "English",
  convite: "This page is also available in English.",

  nivel: {
    critico: {
      nome: "Critical",
      singular: "Critical",
      explicacao: "If one is missing, anyone may be able to see or change data that isn't theirs.",
    },
    importante: {
      nome: "Important",
      singular: "Important",
      explicacao:
        "They close common ways in and cover what Brazil's data protection law (LGPD) asks for.",
    },
    basico: {
      nome: "Basic",
      singular: "Basic",
      explicacao:
        "Simple precautions that prevent common problems and help you react when something goes wrong.",
    },
  },

  geral: {
    naoSei: "I'm not sure",
    comecar: "Start the interview",
    voltar: "Back",
    verRegras: "See the rules",
    revisar: "Review the answers",
    abrirRoteiro: "Open the guided review",
    copiado: "Copied",
    baixar: (arquivo) => `Download ${arquivo}`,
    regrasDoApp: "Your app's rules",
    fontes: "Sources:",
    voceConfere: "You check it with the guided review",
    confereSozinha: "Covered by the automatic check",
  },

  erros: {
    outraVersao: (doLink, atual) =>
      `The answers in this link are from version ${doLink} of the questions, and the current one is ${atual}. Answer the interview again to get the updated rules.`,
    ilegivel: "Couldn't read the answers in this link.",
  },

  semRespostas: {
    tituloDoErro: "Couldn't read the answers",
    titulo: "There are no answers yet",
    texto:
      "The interview answers live in the page address. This address has none, so start with the interview or open the link you saved.",
  },

  naoEncontrada: {
    titulo: "This page doesn't exist",
    texto: "The address may have a typo, or the page may have moved.",
    inicio: "Go to the home page",
  },

  inicio: {
    chapeu: "For people building apps with Lovable, Bolt, Cursor or Claude Code",
    titulo: "Before you ask AI to build your app, find out which security rules it needs.",
    intro: (perguntas) =>
      `Then check whether it follows them. ${perguntas} questions about your business, with no technical terms, become rules in the format your tool reads.`,
    verComo: "See how it works",
    semConta: "No account, no sign-up. Your answers don't leave the browser.",
    exemploDeRegras: "Example of rules",
    regras: (n) => contar(n, "rule", "rules"),
    exemplo: "Example: a barbershop with online booking.",
    como: "How it works",
    passos: [
      {
        titulo: "Answer",
        texto:
          'One question per screen, about who uses the app and what it stores. Every question accepts "I\'m not sure", and when in doubt the rule is included.',
      },
      {
        titulo: "Take the rules to your tool",
        texto:
          "The rules come out in the format the tool reads: Lovable's Knowledge, Bolt's instructions, Cursor's rules, CLAUDE.md or AGENTS.md.",
      },
      {
        titulo: "Check",
        texto:
          "In the terminal or on GitHub, the check tests the database access rules and looks for exposed keys. Each failure comes with a request ready to paste into your AI tool.",
      },
    ],
    privacidade: {
      titulo: "Where your answers are kept",
      texto:
        "The answers describe where your app may be fragile, so they don't go to any server. There is no account, no database and no tracking cookie. They stay in the page address, after the #, and only leave your computer if you send someone the link.",
    },
    naoPromete: {
      titulo: "What Alinhavo doesn't promise",
      texto:
        "It doesn't say your app is secure. It defines minimum requirements and shows, one by one, what was checked automatically, what you checked by hand and what still has to be checked.",
    },
    nome: {
      titulo: "Why the name",
      texto:
        "Alinhavo is Portuguese for basting: the loose, temporary stitch that marks where the final seam will go. The interview marks the rules before you build. The check looks at whether the seam followed the marks.",
    },
  },

  ferramenta: {
    titulo: "Where are you building the app?",
    intro:
      "This only changes the format you get at the end. The questions are the same for everyone.",
    legenda: "Tool",
    descricao: {
      lovable: "The rules go into the project's Knowledge.",
      bolt: "The rules go into the project's instructions.",
      cursor: "The rules go into the .cursor/rules folder.",
      claude: "The rules go into CLAUDE.md.",
      agents: "Any tool that reads AGENTS.md.",
    },
    outroAgente: "Another agent",
    naoEscolhi: "I haven't chosen yet",
    noFinal: "You pick the format at the end.",
    banco: "And the database?",
    bancoTexto:
      "Lovable and Bolt usually use Supabase. If you don't know, carry on: you can change it later.",
    bancoLegenda: "Database",
    firebase:
      "With Firebase, for now the automatic check reads the text of the access rules. Access tests that run against the database exist only for Supabase.",
    seguir: "Go to the questions",
  },

  entrevista: {
    todas: "All questions answered",
    pergunta: (n, total) => `Question ${n} of ${total}`,
    porque: "Why this question matters",
    naDuvida: 'When in doubt, choose "I\'m not sure". The rule is included and you check it later.',
    pronto: (n) => `Done. Your app has ${contar(n, "rule", "rules")}.`,
    resumo: (c) => `${c.critico} critical, ${c.importante} important and ${c.basico} basic.`,
    antes: "Before taking them to your tool, you can review the answers.",
    ultima: "Back to the last question",
    deNovo: "Start over",
    exemplo: "Fill in with the barbershop example",
    novas: (n) => `+${contar(n, "rule", "rules")} from that answer`,
    pendentes: (n) =>
      n > 0
        ? `${contar(n, "rule still depends", "rules still depend")} on the next answers.`
        : "No rule depends on another answer.",
  },

  resumo: {
    titulo: "Check your answers",
    intro: "Changing an answer can remove or add rules. The other answers stay as they are.",
    mudar: "Change",
    regras: "rules for your app",
    porNivel: (nivel, n) =>
      `${n} ${{ critico: "critical", importante: "important", basico: "basic" }[nivel]}`,
    guarde: "Save this link",
    guardeTexto:
      "The address of this page holds your answers and nothing else. Save it to come back later, or send it to whoever will build the app with you.",
    copiar: "Copy link",
  },

  regras: {
    titulo: (n) => `Your app's ${contar(n, "rule", "rules")}`,
    intro:
      "Each rule comes from OWASP ASVS, the standard for web application security requirements, or from the LGPD, Brazil's data protection law. When in doubt, more care: every \"I'm not sure\" kept the rule.",
    levar: (ferramenta) => `Take them to ${ferramenta ?? "your tool"}`,
    contagem: (automaticas, outras) =>
      `The automatic check covers ${automaticas} of them. The other ${outras} you check with the guided review, and some of those also go through automatic checks that can find a problem but aren't enough to consider the rule met.`,
  },

  entrega: {
    titulo: (ferramenta) => `Take the rules to ${ferramenta}`,
    intro:
      "The text below is written for the AI, not for you. Pasted in the right place, it applies to every request you make in the project, with no need to repeat it.",
    legenda: "Format",
    passos: (formato, arquivo) => {
      switch (formato) {
        case "lovable":
          return [
            "Open the project in Lovable and go to the project settings.",
            "Under Knowledge, paste the text below and save.",
            "Ask for the app as usual. Lovable now follows the rules in every change.",
          ];
        case "bolt":
          return [
            "Open the project in Bolt and go to the project settings.",
            "In the project instructions, paste the text below and save.",
            "Ask for the app as usual. Bolt now follows the rules in every change.",
          ];
        default:
          return [
            <>
              In the project folder, run the command below. It saves the answers to seguranca.json
              and the rules to {mono(arquivo ?? "")}, without deleting what is already in the file.
            </>,
            <>If you prefer, download the text below and save it as {mono(arquivo ?? "")}.</>,
            "Ask for the app as usual. The tool reads the file on every request.",
          ];
      }
    },
    opcaoDoFormato: "--format",
    copiarComando: "Copy command",
    textoParaColar: "Text to paste",
    barra: (nome, n) => `${nome}, ${contar(n, "rule", "rules")}`,
    copiarTexto: "Copy text",
    arquivoParaBaixar: (formato) => `rules-${formato}.md`,
    depois: "To check later",
    mesmoComando:
      "The same command from the steps saves the answers to seguranca.json, the file the check reads.",
    outroComando:
      "When the code is on GitHub or on your computer, run this command in the project folder. It saves the answers to seguranca.json, the file the check reads.",
    comoFunciona: "How the check works",
    jaExiste: "Does the app already exist?",
    jaExisteTexto:
      "Paste the text the same way and ask the AI to review what is already done against the critical rules, one at a time.",
    construido: "After you build it",
    construidoTexto:
      "Some of the rules you check by looking at the settings or using the app. The guided review tells you what to look at for each one.",
  },

  roteiro: {
    titulo: "Guided review",
    intro:
      'These rules depend on looking at the settings or using the app. For each one, the review tells you what to look at. If something is missing, mark "To do" and paste the request into your tool. Your marks stay only in this page\'s address.',
    respondidas: (n, total) => `${n} of ${total} answered`,
    faltando: (n) => `${n} to do`,
    oQueOlhar: "What to look at",
    situacao: (id) => `Status of ${id}`,
    conferi: "Checked",
    falta: "To do",
    pedido: "Request to paste into your AI tool",
    copiarPedido: "Copy request",
    noTerminal: (
      <>
        The rules that the automatic check covers on its own are not listed here. They show up in
        the terminal or GitHub Action result. In the terminal, the same review runs with{" "}
        {mono("npx alinhavo review")} and saves your marks to seguranca.json.
      </>
    ),
    voltar: "Back to the rules",
  },

  conferir: {
    titulo: "Check whether the app follows the rules",
    intro:
      "The check runs in your project, not on a server of ours. It covers on its own what it can, shows each problem with a request ready to paste into your AI tool, and lists what still depends on you.",
    terminal: "In the terminal",
    ondeRodar: "In the project folder, with Node installed",
    situacao: { conferido: "[checked", falhou: "[failed]", aConferir: "[not checked yet]" },
    saida: `$ npx alinhavo check
[checked]          AC-01    Each person only sees and changes their own records
[checked]          AC-02    Permissions are checked on the server, not just on the screen
[failed]           AC-03    Every database table has access rules turned on
[not checked yet]  AC-04    People who haven't signed in can't read or write the data of those who have an account
[checked]          SEG-01   No secret key is exposed in the browser or in the repository
[not checked yet]  AUT-01   Sign-in attempts with a wrong password are limited
[not checked yet]  AUT-02   Passwords have at least 8 characters and can't be leaked ones
...

1 problem in the code:

1. [AC-03] supabase/migrations/20261127000000_bookings.sql:42
   The table public.reminders is created here and no migration turns on Row Level Security for it.
   Request to paste into your AI tool:
   The table public.reminders, created in supabase/migrations/20261127000000_bookings.sql, has
   no Row Level Security, and with the app's public key anyone can read and delete what is in
   it. Create a new migration (don't edit the ones that already ran) with "alter table
   public.reminders enable row level security;" and with policies that allow only what each
   kind of visitor needs. A table with no policy at all stays closed, which is better than open.

13 requirements still need to be checked by hand. Run "npx alinhavo review" to go through them.`,
    oQueFaz: (
      <>
        The check reads the code looking for exposed secret keys, tables without Row Level Security,
        columns that store card numbers, open Firebase rules and interview answers that the code
        contradicts. In Supabase projects, it also runs the access tests against the local database
        ({mono("supabase start")}, which uses Docker) and checks that they fail when the access rule
        is removed. Without the database, those rules show up as "could not run", and the rest works
        the same way.
      </>
    ),
    github: "On GitHub",
    githubTexto: (
      <>
        On every change to the repository, the GitHub Action starts the database, runs the same
        check and gives the commit a red mark when something fails. Create the file{" "}
        {mono(".github/workflows/alinhavo.yml")}:
      </>
    ),
    job: "check",
    sozinho: "What can't be checked automatically",
    sozinhoTexto: (
      <>
        Some of the rules depend on looking at the settings or using the app, like the limit on
        sign-in attempts or the privacy page. For those, the guided review tells you what to look
        at, rule by rule, here on the site or with {mono("npx alinhavo review")} in the terminal.
      </>
    ),
    relatorio: (
      <>
        With {mono("npx alinhavo report")}, the result goes to the file SECURITY-REPORT.md: what was
        checked, what failed and what still has to be checked. It never says the app is secure.
      </>
    ),
  },
};
