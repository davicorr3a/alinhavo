const DENTRO_DA_ASSERCAO =
  "A tentativa de acesso precisa acontecer dentro da própria asserção: use throws_ok para o que deve ser bloqueado e, para update e delete, is() sobre um with ... returning que conta as linhas afetadas. Não faça a tentativa num comando solto antes da asserção.";

const SO_AS_PROPRIAS =
  "O banco pode já ter outros dados: confira só as linhas que o próprio teste criou, e não o total da tabela.";

const pedidoDeTestes = (tabela: string) =>
  `Crie em supabase/tests um teste pgTAP para a tabela ${tabela} que entra como um usuário (set local role authenticated e request.jwt.claims) e confere duas coisas: o que ele consegue fazer com as próprias linhas e o que ele não consegue fazer com as linhas de outro usuário. Comece a descrição de cada asserção com "alinhavo: ${tabela} permitido" ou "alinhavo: ${tabela} negado", seguido do que ela confere, escrita como texto fixo entre aspas simples. Precisa existir pelo menos uma asserção de cada tipo, e cada uma tem que falhar se a regra de acesso for removida. ${DENTRO_DA_ASSERCAO} ${SO_AS_PROPRIAS}`;

/**
 * Tudo o que a CLI escreve em português. O `en.ts` tem o mesmo tipo, então uma
 * mensagem nova só em uma das línguas não passa no typecheck.
 */
export const pt = {
  arquivoDoRelatorio: "SEGURANCA.md",
  nivel: { critico: "crítico", importante: "importante", basico: "básico" },
  situacao: {
    conferido: "conferido",
    "conferido à mão": "conferido à mão",
    falhou: "falhou",
    "falta fazer": "falta fazer",
    "não conferido": "não conferido",
    "a conferir": "a conferir",
  },
  dataCurta: (data: Date) => data.toLocaleDateString("pt-BR"),
  dataPorExtenso: (data: Date) =>
    data.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }),

  comandos: {
    programa: "Define e confere os requisitos mínimos de segurança de um app web.",
    idioma: "idioma das mensagens: pt ou en",
    idiomaDesconhecido: (idioma: string) => `Não conheço o idioma "${idioma}". Use pt ou en.`,
    outroIdioma: "In English: npx alinhavo --lang en --help",
    init: "Salva no projeto as respostas da entrevista feita no site.",
    codigo: "o código que o site mostra no fim da entrevista",
    formato: (formatos: string) =>
      `grava também as regras no arquivo que a ferramenta de IA lê (${formatos})`,
    formatoDesconhecido: (formato: string, formatos: string) =>
      `Não conheço o formato "${formato}". Use um destes: ${formatos}.`,
    verificar: "Confere o projeto contra os requisitos que valem para ele.",
    estrito:
      "falha também quando uma verificação não pôde rodar, como os testes de acesso com o banco parado",
    roteiro:
      "Passa pelos requisitos que dependem de conferência manual e guarda o que você marcar.",
    tudo: "passa também pelos requisitos que já foram conferidos",
    relatorio: (arquivo: string) => `Roda a verificação e grava o ${arquivo} com o resultado.`,
  },

  projeto: {
    semRespostas: (arquivo: string) =>
      `Não achei o ${arquivo} nesta pasta. Rode "alinhavo init" primeiro.`,
    conferenciasInvalidas: (arquivo: string) =>
      `As conferências manuais do ${arquivo} estão num formato que não conheço. Apague o campo "conferenciasManuais" e rode o roteiro de novo.`,
    respostasSalvas: (arquivo: string, total: number) =>
      `Respostas salvas em ${arquivo}. Seu app tem ${total} requisitos para cumprir.`,
  },

  entrega: {
    criado: (arquivo: string) => `Regras gravadas em ${arquivo}.`,
    acrescentado: (arquivo: string) =>
      `Regras acrescentadas ao fim do ${arquivo}, entre marcadores. O que já estava no arquivo ficou como estava.`,
    atualizado: (arquivo: string) => `Regras atualizadas em ${arquivo}.`,
    avisoDoTrecho:
      'Trecho gerado pelo "npx alinhavo init": o que for mudado aqui dentro se perde na próxima vez.',
    outraLingua: (arquivo: string) =>
      `O projeto também tem as regras em ${arquivo}, em outra língua. Apague esse arquivo para a IA não ler duas versões.`,
    semArquivo: (ferramenta: string) =>
      `O ${ferramenta} não lê as regras de um arquivo do projeto. Copie o texto no site e cole na ferramenta.`,
    marcadoresQuebrados: (arquivo: string, inicio: string, fim: string) =>
      `Os marcadores do Alinhavo em ${arquivo} estão incompletos ou repetidos. Deixe um "${inicio}" e um "${fim}", ou apague os dois, e rode de novo.`,
    arquivoAlheio: (arquivo: string) =>
      `Já existe um ${arquivo} que não foi gerado pelo Alinhavo. Mude o nome dele ou apague, e rode de novo.`,
  },

  verificar: {
    divergencias: (n: number) =>
      `${n} resposta(s) da entrevista que o código contradiz. Com elas, a lista acima fica incompleta:`,
    resposta: (texto: string) => `Resposta: ${texto}`,
    codigoIndica: (texto: string) => `O código indica: ${texto}`,
    entram: (n: number, lista: string) => `Com a correção, entram ${n} requisito(s): ${lista}.`,
    comoCorrigir: (codigo: string) =>
      `Se o código estiver certo, atualize as respostas. As perguntas que passam a aparecer ficam sem resposta e contam como "Não sei" até você refazer a entrevista:\n   npx alinhavo init ${codigo}\nSe o código estiver errado, tire dele o que não devia estar lá e rode a verificação de novo.`,
    problemasNoCodigo: (n: number) => `${n} problema(s) no código:`,
    problemasDeAcesso: (n: number) => `${n} problema(s) nos testes de acesso:`,
    pedido: "Pedido para colar na IA:",
    acessoNaoConferido: (motivo: string) => `Testes de acesso não conferidos: ${motivo}`,
    faltaFazer: (n: number) => `${n} requisito(s) marcados como falta fazer no roteiro guiado.`,
    aConferir: (n: number) =>
      `${n} requisito(s) ainda precisam ser conferidos à mão. Rode "npx alinhavo roteiro" para passar por eles.`,
  },

  roteiro: {
    respostas: {
      s: "s",
      sim: "s",
      n: "n",
      nao: "n",
      não: "n",
      p: "p",
      pular: "p",
      q: "q",
      sair: "q",
      parar: "q",
    } as Record<string, "s" | "n" | "p" | "q">,
    tudoConferido: (n: number) =>
      `Os ${n} requisitos que dependem de conferência manual já foram conferidos. Para passar por eles de novo, rode com --tudo.`,
    inicio: (n: number) =>
      `${n} requisito(s) para conferir à mão. Para cada um, responda s (está feito), n (falta fazer), p (pular) ou q (parar). As respostas ficam no seguranca.json.`,
    porque: (texto: string) => `Por quê: ${texto}`,
    como: (texto: string) => `Como conferir: ${texto}`,
    pista: (texto: string) => `Pista da verificação: ${texto}`,
    daUltimaVez: (data: string, situacao: string) => `Da última vez, em ${data}: ${situacao}.`,
    pergunta: "Está feito? (s/n/p/q) ",
    respostaInvalida: "Responda s, n, p ou q.",
    resumo: (conferidos: number, falta: number, pulados: number, restantes: number) =>
      `Conferidos à mão: ${conferidos}. Falta fazer: ${falta}. Pulados: ${pulados}.${restantes > 0 ? ` Ficaram para depois: ${restantes}.` : ""}`,
  },

  relatorio: {
    como: {
      acesso: "testes de acesso do banco",
      codigo: "checagem no código",
      roteiro: "roteiro guiado",
    },
    titulo: "Segurança deste app",
    introducao:
      "Este arquivo lista os requisitos mínimos de segurança deste app, definidos com o Alinhavo a partir de uma entrevista sobre o negócio, e o resultado da última verificação. Ele não diz que o app está seguro: diz o que foi conferido, o que falhou e o que ainda falta conferir.",
    ultimaVerificacao: (dia: string, versao: string) =>
      `Última verificação em ${dia}, com a base de regras ${versao}. Para atualizar, rode \`npx alinhavo relatorio\` na pasta do projeto.`,
    tabelaDeSituacoes: "| Situação | Requisitos |",
    legenda:
      "Conferido quer dizer que a verificação automática cobre o requisito inteiro e não achou problema. Conferido à mão e falta fazer são as marcações do roteiro guiado (`npx alinhavo roteiro`), com a data em que foram feitas. Não conferido é uma verificação automática que existe, mas não pôde rodar. A conferir é o que ainda não foi conferido de nenhum jeito.",
    divergencias: "Respostas que o código contradiz",
    divergenciasIntroducao:
      "Estas respostas da entrevista não batem com o que está no código. Enquanto elas não forem corrigidas, a lista de requisitos abaixo fica incompleta.",
    respostaECodigo: (atual: string, sugerida: string) =>
      `Resposta: ${atual} O código indica: ${sugerida}`,
    comoCorrigir:
      'Se o código estiver certo, atualize as respostas e gere o relatório de novo. As perguntas que passam a aparecer ficam sem resposta e contam como "Não sei" até a entrevista ser refeita:',
    requisitos: "Requisitos",
    tabelaDeRequisitos: "| Requisito | Nível | Situação | Como é conferido |",
    emData: (data: string) => ` em ${data}`,
    falhou: "O que falhou",
    falhouIntroducao:
      "Cada problema vem com um pedido de correção, em citação, pronto para colar na ferramenta de IA.",
    onde: (arquivo: string, linha?: number) =>
      linha ? `No arquivo \`${arquivo}\`, linha ${linha}.` : `No arquivo \`${arquivo}\`.`,
    testesDeAcesso: "Testes de acesso do banco",
    marcadoComoFalta: (data?: string) =>
      `Marcado como falta fazer no roteiro guiado${data ? ` em ${data}` : ""}.`,
    faltaConferir: "O que falta conferir",
    acessoNaoRodou: (motivo: string) => `Os testes de acesso do banco não rodaram. ${motivo}`,
    rodeORoteiro:
      "Para conferir à mão, rode `npx alinhavo roteiro`: ele passa pelos requisitos um por um e guarda o que você marcar.",
    respostas: "Respostas da entrevista",
    gravado: (arquivo: string, n: Record<string, number>) =>
      `Relatório gravado em ${arquivo}. Conferidos: ${n.conferido}. Conferidos à mão: ${n["conferido à mão"]}. Falharam: ${n.falhou}. Falta fazer: ${n["falta fazer"]}. Não conferidos: ${n["não conferido"]}. A conferir: ${n["a conferir"]}.`,
  },

  divergencia: {
    sinal: {
      login: "login",
      papel: "papel de usuário",
      empresa: "dados separados por empresa",
      dadoPessoal: "coluna com dado pessoal",
      emailDeLogin: "login, que guarda o e-mail de quem entra",
      dadoSensivel: "coluna com dado sensível",
      pagamento: "pagamento",
      cartao: "coluna com dado de cartão",
      arquivo: "envio de arquivo",
      textoVisivel: "tabela de texto que outras pessoas leem",
      semLogin: "gravação sem login",
      servico: "serviço externo",
    },
    naoApareceu: "Não apareceu na entrevista, por causa de outra resposta.",
    maisTrechos: (n: number) => `e mais ${n} trecho(s) do mesmo tipo`,
    pistaComSobra: (lista: string, semUso: string) =>
      `as migrações têm estas colunas com dado pessoal: ${lista}. Nenhum arquivo de código cita ${semUso}, então confira se o app precisa delas.`,
    pistaSemSobra: (lista: string) =>
      `as migrações têm estas colunas com dado pessoal: ${lista}. Todas aparecem no código; confira se cada uma é mesmo necessária.`,
  },

  segredos: {
    tipo: {
      serviceRole: "chave service_role do Supabase",
      supabase: "chave secreta do Supabase",
      stripe: "chave secreta do Stripe",
      anthropic: "chave da Anthropic",
      openai: "chave da OpenAI",
      github: "token do GitHub",
      privada: "chave privada",
    },
    nomeSuspeito: (variavel: string, prefixo: string) =>
      `A variável ${variavel} começa com ${prefixo}, então o valor dela vai para o navegador, e o nome indica um segredo.`,
    nomeSuspeitoPedido: (variavel: string, arquivo: string, prefixo: string) =>
      `A variável ${variavel} (em ${arquivo}) começa com ${prefixo}, e tudo que tem esse prefixo vai junto com o código do navegador, onde qualquer visitante consegue ler. Tire o prefixo e use essa chave só no servidor, numa Edge Function do Supabase ou numa rota de servidor, fazendo o navegador chamar essa função em vez de usar a chave. Depois gere uma chave nova no painel do serviço e apague a antiga, porque a atual pode já ter sido copiada.`,
    publica: (variavel: string, tipo: string, trecho: string) =>
      `A variável ${variavel} guarda uma ${tipo} (${trecho}) e, pelo prefixo, vai para o navegador.`,
    publicaPedido: (variavel: string, arquivo: string, tipo: string) =>
      `A variável ${variavel} (em ${arquivo}) guarda uma ${tipo}, e o prefixo faz ela ir junto com o código do navegador. Use essa chave só no servidor, numa Edge Function do Supabase ou numa rota de servidor, com uma variável sem prefixo público. No navegador, use só a chave pública (a anon ou publishable, no Supabase). Depois gere uma chave secreta nova no painel do serviço e apague a antiga, porque a atual pode já ter sido copiada.`,
    noRepositorio: (tipo: string, trecho: string) =>
      `O arquivo tem uma ${tipo} (${trecho}) e vai para o repositório.`,
    noRepositorioPedido: (arquivo: string, tipo: string) =>
      `O arquivo ${arquivo} tem uma ${tipo} escrita nele, e esse arquivo vai para o repositório. Tire a chave do arquivo e guarde-a numa variável de ambiente do servidor, sem prefixo público como VITE_ ou NEXT_PUBLIC_. Coloque os arquivos .env no .gitignore. Depois gere uma chave nova no painel do serviço e apague a antiga: a que foi para o repositório continua no histórico dele.`,
  },

  rls: {
    semRls: (tabela: string) =>
      `A tabela ${tabela} é criada aqui e nenhuma migração liga a Row Level Security nela.`,
    semRlsPedido: (tabela: string, arquivo: string) =>
      `A tabela ${tabela}, criada em ${arquivo}, está sem Row Level Security, e com a chave pública do app qualquer pessoa consegue ler e apagar o que está nela. Crie uma migração nova (não edite as que já rodaram) com "alter table ${tabela} enable row level security;" e com políticas que liberem só o que cada tipo de visitante precisa. Uma tabela sem política nenhuma fica fechada, o que é melhor do que aberta.`,
  },

  firebase: {
    modoDeTeste: (regra: string) =>
      `A regra "${regra}" é a do modo de teste do Firebase: libera tudo para qualquer pessoa até a data marcada.`,
    aberta: (regra: string, escrita: boolean) =>
      `A regra "${regra}" libera ${escrita ? "a escrita" : "a leitura de todos os documentos"} para qualquer pessoa, mesmo sem login.`,
    abertaPedido: (regra: string, arquivo: string, linha: number, altera: boolean) =>
      `A regra "${regra}" em ${arquivo} (linha ${linha}) deixa qualquer pessoa ${altera ? "ler e alterar" : "ler"} os dados, mesmo sem login. Troque por regras por coleção com condições reais: request.auth != null para quem precisa estar logado e request.auth.uid == o id do dono para os dados de cada pessoa. Libere sem login só a leitura do que precisa ser público, como a lista de serviços, coleção por coleção e nunca em /{document=**}. Depois escreva um teste com o emulador do Firebase que tenta ler e gravar sem login e falha.`,
    realtime: (regra: string, escrita: boolean) =>
      `A regra ${regra} libera ${escrita ? "a escrita" : "a leitura do banco inteiro"} para qualquer pessoa, mesmo sem login.`,
    realtimePedido: (regra: string, arquivo: string, linha: number, escrita: boolean) =>
      `A regra ${regra} em ${arquivo} (linha ${linha}) deixa qualquer pessoa ${escrita ? "gravar" : "ler"} no Realtime Database, mesmo sem login. Troque por regras por caminho com condições reais, como "auth != null" para quem precisa estar logado e "auth.uid === $uid" para os dados de cada pessoa, e libere sem login só a leitura do que precisa ser público.`,
  },

  next: {
    afetado: (atual: string, alvo: string, temMiddleware: boolean) =>
      `O projeto usa o Next.js ${atual}, afetado pela CVE-2025-29927: um cabeçalho na requisição faz o Next.js pular o middleware${temMiddleware ? ", e o projeto tem um middleware" : ""}. A correção está na ${alvo}.`,
    afetadoPedido: (atual: string, alvo: string, arquivo: string) =>
      `O projeto usa o Next.js ${atual}, que tem a falha CVE-2025-29927: quem manda o cabeçalho x-middleware-subrequest faz o Next.js pular o middleware, e com ele qualquer checagem de login que esteja lá. Atualize o Next.js para a ${alvo} ou uma versão mais nova, rode a instalação de novo para atualizar o ${arquivo} e confira que o app continua funcionando. Não dependa só do middleware para proteger páginas: confira a sessão também em cada rota do servidor e nas regras do banco.`,
  },

  cartao: {
    guarda: {
      codigo: "o código de segurança do cartão",
      senha: "uma senha de cartão ou de banco",
      numero: "o número do cartão",
    },
    coluna: (tabela: string, coluna: string, guarda: string) =>
      `A coluna ${tabela}.${coluna} guarda ${guarda}.`,
    apagarPorMigracao: (tabela: string, coluna: string) =>
      `Crie uma migração nova (não edite as que já rodaram) que apague a coluna ${coluna} da tabela ${tabela}`,
    apagarDoEsquema: (arquivo: string, coluna: string) =>
      `Tire o campo ${coluna} do esquema em ${arquivo} e gere a migração que apaga a coluna`,
    colunaPedido: (
      tabela: string,
      coluna: string,
      arquivo: string,
      guarda: string,
      apagar: string,
    ) =>
      `A coluna ${coluna} da tabela ${tabela}, definida em ${arquivo}, guarda ${guarda}. O app não pode guardar esse dado: quem guarda é a plataforma de pagamento, que segue o PCI DSS. ${apagar}, tire do código tudo que lê ou grava esse dado e use o checkout ou o componente de pagamento da plataforma (Mercado Pago, Stripe, Pagar.me), que coleta o cartão sem ele passar pelo app. Se precisar mostrar qual cartão foi usado, guarde só os 4 últimos dígitos e a bandeira que a plataforma devolve.`,
  },

  banco: {
    soSupabase: "Por enquanto os testes de acesso só são conferidos em projetos Supabase.",
    migracoesFora: (pasta: string) =>
      `As migrações estão em ${pasta}. Vou aplicá-las numa transação desfeita a cada rodada, então o banco local precisa estar vazio.`,
    semConfiguracao:
      'O projeto tem a pasta supabase, mas não tem o arquivo de configuração (supabase/config.toml ou config.jsonc). Ferramentas como o Bolt não incluem esse arquivo. Rode "supabase init" na pasta do projeto, depois "supabase start", e tente de novo.',
    semProjectId: "Não achei o project_id na configuração do Supabase.",
    semDocker: "Não consegui chamar o Docker. Ele está instalado e aberto?",
    parado: (conteiner: string) =>
      `O banco local do Supabase não está rodando (contêiner ${conteiner}). Rode "supabase start" e tente de novo.`,
  },

  acesso: {
    pedidoDeTestes,
    pedidoDeTestesDeFechada: (tabela: string) =>
      `A tabela ${tabela} não tem nenhuma política de acesso, então só funções do banco a usam. Crie em supabase/tests um teste pgTAP que entra como um usuário (set local role authenticated e request.jwt.claims) e como visitante (set local role anon) e confere que nenhum dos dois lê, cria, altera ou apaga linhas dela. Comece a descrição de cada asserção com "alinhavo: ${tabela} negado", seguido do que ela confere, escrita como texto fixo entre aspas simples. Cada asserção tem que falhar se a Row Level Security da tabela for desligada. ${DENTRO_DA_ASSERCAO}`,
    negadoVazio: (descricao: string, tabela: string) =>
      `O teste "${descricao}" continua passando com a Row Level Security de ${tabela} desligada, então ele não confere bloqueio nenhum.`,
    negadoVazioPedido: (descricao: string, arquivo: string, tabela: string) =>
      `O teste "${descricao}" em ${arquivo} passa mesmo quando a tabela ${tabela} fica sem Row Level Security durante a asserção. Reescreva a asserção para que ela tente, como um usuário, ler ou alterar uma linha de outro usuário e confirme que não conseguiu. ${DENTRO_DA_ASSERCAO} Se a asserção confere outra regra que não é de acesso (horário, formato, duplicidade), mantenha o teste e só tire o "alinhavo:" do começo da descrição.`,
    permitidoVazio: (descricao: string, tabela: string) =>
      `O teste "${descricao}" continua passando sem nenhuma política em ${tabela}, então ele não confere que o dono consegue usar os próprios dados.`,
    permitidoVazioPedido: (descricao: string, arquivo: string, tabela: string) =>
      `O teste "${descricao}" em ${arquivo} passa mesmo quando a tabela ${tabela} fica sem nenhuma política de acesso durante a asserção. Reescreva a asserção para que ela leia ou altere, como um usuário, uma linha dele mesmo e confirme o resultado. Um lives_ok sozinho não basta: quando a política bloqueia um update ou delete, o comando não dá erro, só não muda nada. Confira o resultado com is() ou results_eq(). A asserção precisa falhar se a política que libera o dono for removida.`,
    migracoesQuebradas: (erro: string) =>
      `Não consegui aplicar as migrações do projeto no banco local: ${erro}. Se o banco local já tem essas tabelas, rode "supabase db reset" e tente de novo.`,
    migracoesQuebradasPedido: (erro: string) =>
      `As migrações do banco não rodam do começo num banco vazio. O primeiro erro foi "${erro}". Corrija as migrações para que elas criem o banco inteiro, na ordem, sem depender de nada criado à mão.`,
    rlsDesligada: (tabela: string) =>
      `A tabela ${tabela} está com a Row Level Security desligada: qualquer pessoa com a chave pública lê e altera tudo.`,
    rlsDesligadaPedido: (tabela: string) =>
      `Ative a Row Level Security na tabela ${tabela} e crie políticas que liberem só o necessário. Se ela guarda dados de usuários, cada um só pode ler, criar, alterar e apagar as próprias linhas. ${pedidoDeTestes(tabela)}`,
    semDono:
      "Não achei nenhuma tabela com dono (ligada a auth.users ou com política que usa auth.uid()), então não deu para conferir quem pode ver cada registro.",
    semDonoPedido:
      "Garanta que toda tabela com dados de um usuário tenha uma coluna que referencia auth.users(id), como user_id uuid not null references auth.users(id), e políticas de Row Level Security que comparem essa coluna com auth.uid().",
    semTestes: "Não existe nenhum teste do banco em supabase/tests.",
    testeParou: (arquivo: string, erro: string) =>
      `O teste ${arquivo} parou com erro: ${erro}. O que vem depois desse ponto no arquivo não rodou.`,
    testeParouPedido: (arquivo: string, erro: string) =>
      `O arquivo ${arquivo} para no meio com o erro "${erro}". Corrija o teste para que ele rode até o fim, sem apagar nenhuma asserção.`,
    testeFalhou: (descricao: string) => `O teste "${descricao}" falhou.`,
    testeFalhouPedido: (descricao: string, arquivo: string, tabela?: string) =>
      `O teste "${descricao}" em ${arquivo} falha ao rodar no banco. Descubra se o erro está na política de acesso${tabela ? ` da tabela ${tabela}` : ""} ou no teste e corrija. Se o teste conta todas as linhas da tabela, ele quebra quando o banco já tem dados: conte só as linhas que ele mesmo criou. Não apague nem afrouxe o teste só para ele passar.`,
    outroSchema: (tabela: string) =>
      `Os testes marcam a tabela ${tabela}, mas a verificação só confere tabelas do schema public.`,
    outroSchemaPedido: (tabela: string) =>
      `Os testes em supabase/tests usam "alinhavo: ${tabela}" na descrição. Só as tabelas do schema public levam essa marcação. Tire o "alinhavo: ${tabela} permitido" ou "negado" do começo dessas descrições e deixe as asserções como estão: elas continuam valendo no supabase test db.`,
    tabelaInexistente: (tabela: string) =>
      `Os testes marcam a tabela ${tabela}, que não existe no schema public.`,
    tabelaInexistentePedido: (tabela: string) =>
      `Os testes em supabase/tests usam "alinhavo: ${tabela}" na descrição, mas não existe tabela public.${tabela}. Se o nome está errado, corrija para o nome real da tabela. Se a tabela é de outro schema, como a storage.objects dos arquivos, tire o "alinhavo:" dessas descrições: só as tabelas do schema public levam a marcação, e as asserções continuam valendo sem ela.`,
    faltaPermitido: '"permitido" (o dono consegue usar os próprios dados)',
    faltaNegado: '"negado" (outra pessoa não consegue)',
    faltaCaso: (tabela: string, casos: string[]) =>
      `A tabela ${tabela} não tem teste do caso ${casos.join(" nem do caso ")}.`,
    mutacaoFalhou: (tabela: string, arquivo: string, erro?: string) =>
      `Não consegui remover a regra de acesso de ${tabela} para conferir os testes de ${arquivo}: ${erro ?? "erro desconhecido"}`,
    mutacaoFalhouPedido:
      "Isso é uma falha da verificação, não do app. Rode de novo e, se continuar, abra uma issue no Alinhavo com esta mensagem.",
    assercaoPerdida: (descricao: string, arquivo: string) =>
      `Não achei no arquivo ${arquivo} o comando da asserção "${descricao}".`,
    assercaoPerdidaPedido: (descricao: string, arquivo: string) =>
      `Em ${arquivo}, escreva a descrição da asserção "${descricao}" como texto fixo entre aspas simples, dentro do próprio comando da asserção, sem montar o texto com format() ou concatenação.`,
  },
};

export type Textos = typeof pt;
