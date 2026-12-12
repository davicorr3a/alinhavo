import { type ArquivoDoProjeto, linhaDe } from "../codigo/arquivos.js";
import { apagarComentariosETextos, lerMigracoes } from "../codigo/rls.js";

/** Um trecho do projeto que indica qual deveria ser a resposta de uma pergunta. */
export interface Sinal {
  /** A pergunta que o sinal contradiz. */
  pergunta: string;
  /** As respostas que o código indica. Pode incluir perguntas de que ela depende. */
  sugestao: Record<string, string>;
  arquivo: string;
  linha: number;
  /** O que foi achado, para a pessoa conferir. */
  evidencia: string;
}

interface Regra {
  pergunta: string;
  sugestao: Record<string, string>;
  descricao: string;
  dependencias?: RegExp;
  codigo?: RegExp;
  /** Procurado nas migrações sem comentários e sem o conteúdo de textos e funções. */
  migracao?: RegExp;
  /** Nomes de coluna, procurados como definição de coluna nas migrações. */
  colunas?: RegExp;
  /** Nomes de tabela, procurados em create table. */
  tabelas?: RegExp;
}

export const COLUNAS_PESSOAIS =
  /^(?:cpf|rg|cnh|passaporte|passport|email|e_mail|telefone|phone|phone_number|celular|whatsapp|endereco|address|logradouro|cep|zip_code|data_nascimento|data_de_nascimento|birth_date|birthdate|date_of_birth|nome_completo|full_name|first_name|last_name|sobrenome)$/;

export const COLUNAS_SENSIVEIS =
  /^(?:alergias?|allerg(?:y|ies)|medicamentos?|medications?|diagnostico|diagnosis|tipo_sanguineo|blood_type|doencas?|diseases?|prontuario|anamnese|religiao|religion|etnia|ethnicity|cor_raca|orientacao_sexual|sexual_orientation|biometria|biometrics?|impressao_digital|fingerprint|deficiencia|disability|gestante|pregnant)$/;

const CONTAS = { contas: "sim" };
const PAGAMENTO_POR_PLATAFORMA = { pagamento: "plataforma" };

// O catálogo fica de propósito com sinais que quase nunca aparecem num app
// em que a resposta "não" está certa. Na dúvida, um sinal fica de fora: um
// alarme falso aqui faz a pessoa desconfiar da verificação inteira.
const LOGIN = {
  codigo:
    /\.auth\s*\.\s*(?:signUp|signInWithPassword|signInWithOtp|signInWithOAuth|signInWithIdToken)\s*\(|\b(?:createUserWithEmailAndPassword|signInWithEmailAndPassword|signInWithPopup|signInWithRedirect|sendSignInLinkToEmail|signInWithPhoneNumber)\s*\(/,
  dependencias:
    /^(?:next-auth|@auth\/[\w.-]+|@clerk\/[\w.-]+|better-auth|lucia|@supabase\/auth-ui-react|@kinde-oss\/[\w.-]+|@auth0\/[\w.-]+)$/,
  migracao: /\bauth\s*\.\s*uid\s*\(\s*\)|\breferences\s+auth\s*\.\s*users\b/i,
};

const REGRAS: Regra[] = [
  { pergunta: "contas", sugestao: CONTAS, descricao: "login", ...LOGIN },
  {
    pergunta: "papeis",
    sugestao: { ...CONTAS, papeis: "sim" },
    descricao: "papel de usuário",
    migracao:
      /\bcreate\s+type\s+(?:public\s*\.\s*)?"?(?:app_role|user_role|role|roles|papel|papeis)"?\s+as\s+enum\b/i,
    tabelas: /^(?:user_roles|roles|papeis|papeis_de_usuario)$/,
    colunas: /^(?:role|papel|is_admin|is_staff|is_manager)$/,
  },
  {
    pergunta: "outros_negocios",
    sugestao: { ...CONTAS, outros_negocios: "sim" },
    descricao: "dados separados por empresa",
    colunas: /^(?:tenant_id|organization_id|org_id|workspace_id)$/,
  },
  {
    pergunta: "dados_pessoais",
    sugestao: { dados_pessoais: "sim" },
    descricao: "coluna com dado pessoal",
    colunas: COLUNAS_PESSOAIS,
  },
  {
    // A própria pergunta diz que o e-mail usado para entrar conta como dado
    // pessoal. Vem depois das colunas, que convencem mais quando existem.
    pergunta: "dados_pessoais",
    sugestao: { dados_pessoais: "sim" },
    descricao: "login, que guarda o e-mail de quem entra",
    ...LOGIN,
  },
  {
    pergunta: "dados_sensiveis",
    sugestao: { dados_pessoais: "sim", dados_sensiveis: "sim" },
    descricao: "coluna com dado sensível",
    colunas: COLUNAS_SENSIVEIS,
  },
  {
    pergunta: "pagamento",
    sugestao: PAGAMENTO_POR_PLATAFORMA,
    descricao: "pagamento",
    dependencias:
      /^(?:stripe|@stripe\/[\w.-]+|mercadopago|@mercadopago\/[\w.-]+|pagarme|@pagarme\/[\w.-]+|asaas|@paypal\/[\w.-]+|braintree|@lemonsqueezy\/[\w.-]+|iugu|gerencianet-node-sdk|sdk-node-apis-efi)$/,
    codigo:
      /\b(?:api\.stripe\.com|checkout\.stripe\.com|buy\.stripe\.com|api\.mercadopago\.com|api\.pagar\.me|api\.asaas\.com|api-m\.paypal\.com|pay\.hotmart\.com|pay\.kiwify\.com\.br|api\.abacatepay\.com)\b/,
    colunas: /^(?:stripe_\w+|mercadopago_\w+|payment_intent_id|checkout_session_id)$/,
  },
  {
    pergunta: "pagamento",
    sugestao: { pagamento: "guarda_dados" },
    descricao: "coluna com dado de cartão",
    colunas: /^(?:card_number|numero_cartao|numero_do_cartao|cartao_numero|cvv|cvc)$/,
  },
  {
    pergunta: "arquivos",
    sugestao: { arquivos: "sim" },
    descricao: "envio de arquivo",
    codigo:
      /\.storage\s*\.\s*from\s*\([^)]*\)\s*\.\s*(?:upload|uploadToSignedUrl|createSignedUploadUrl)\s*\(|\b(?:uploadBytes|uploadBytesResumable|uploadString)\s*\(|\btype\s*=\s*["'{`]*file["'}`]/,
    dependencias:
      /^(?:uploadthing|@uploadthing\/[\w.-]+|react-dropzone|@vercel\/blob|cloudinary|next-cloudinary|filepond|react-filepond|@uppy\/[\w.-]+)$/,
    migracao: /\bstorage\s*\.\s*buckets\b|\bon\s+storage\s*\.\s*objects\b/i,
  },
  {
    pergunta: "texto_visivel",
    sugestao: { texto_visivel: "sim" },
    descricao: "tabela de texto que outras pessoas leem",
    tabelas: /^(?:comments|comentarios|reviews|avaliacoes|depoimentos|testimonials|posts)$/,
  },
  {
    pergunta: "formulario_aberto",
    sugestao: { formulario_aberto: "sim" },
    descricao: "gravação sem login",
    // Política de insert para quem não entrou, ou aberta a todos com check (true).
    migracao:
      /\bcreate\s+policy\b[^;]*?\bfor\s+(?:insert|all)\b(?:[^;]*?\bto\s+(?:[\w",\s]*\b)?anon\b|(?:(?!\bto\b)[^;])*?\bwith\s+check\s*\(\s*true\s*\)|[^;]*?\bto\s+public\b[^;]*?\bwith\s+check\s*\(\s*true\s*\))/i,
    codigo: /\ballow\s+(?:create|write)\s*:\s*if\s+true\b/,
  },
  {
    pergunta: "servicos_externos",
    sugestao: { servicos_externos: "sim" },
    descricao: "serviço externo",
    dependencias:
      /^(?:resend|@sendgrid\/mail|nodemailer|postmark|mailgun\.js|@mailchimp\/[\w.-]+|twilio|openai|@anthropic-ai\/sdk|@google\/generative-ai|@google\/genai|ai|@ai-sdk\/[\w.-]+|@mistralai\/mistralai|groq-sdk|replicate|@react-google-maps\/api|@googlemaps\/[\w.-]+|@vis\.gl\/react-google-maps|mapbox-gl|react-map-gl|leaflet|react-leaflet|stripe|@stripe\/[\w.-]+|mercadopago|@mercadopago\/[\w.-]+|asaas|@paypal\/[\w.-]+)$/,
    codigo:
      /\b(?:api\.resend\.com|api\.sendgrid\.com|api\.twilio\.com|graph\.facebook\.com\/[\w.]+\/\d+\/messages|api\.z-api\.io|api\.openai\.com|api\.anthropic\.com|generativelanguage\.googleapis\.com|ai\.gateway\.lovable\.dev|api\.groq\.com|openrouter\.ai\/api|maps\.googleapis\.com|api\.mapbox\.com|api\.stripe\.com|api\.mercadopago\.com|api\.asaas\.com)\b/,
  },
];

export const CODIGO = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|html|rules)$/;

/** O nome do pacote num import, em qualquer das formas que Node, Vite e Deno aceitam. */
export function nomeDoPacote(especificador: string): string | undefined {
  const semPrefixo = especificador
    .replace(/^(?:npm:|jsr:)/, "")
    .replace(
      /^https?:\/\/(?:esm\.sh|cdn\.skypack\.dev|unpkg\.com|cdn\.jsdelivr\.net\/npm|deno\.land\/x)\//,
      "",
    )
    .replace(/[?#].*$/, "");
  if (/^(?:\.|\/|~|node:|https?:|#)/.test(semPrefixo)) return undefined;
  const partes = semPrefixo.split("/");
  const nome =
    semPrefixo.startsWith("@") && partes.length > 1 ? `${partes[0]}/${partes[1]}` : partes[0];
  if (!nome || nome === "@" || nome.startsWith("@/")) return undefined;
  // Tira a versão: "stripe@14" vira "stripe", "@stripe/stripe-js@2" vira "@stripe/stripe-js".
  return nome.replace(/(?!^)@.*$/, "");
}

interface Ocorrencia {
  arquivo: string;
  linha: number;
  trecho: string;
}

function dependencias(arquivos: ArquivoDoProjeto[]): Map<string, Ocorrencia> {
  const achadas = new Map<string, Ocorrencia>();
  const anotar = (nome: string, arquivo: ArquivoDoProjeto, indice: number) => {
    if (!achadas.has(nome)) {
      achadas.set(nome, {
        arquivo: arquivo.caminho,
        linha: linhaDe(arquivo.texto, indice),
        trecho: nome,
      });
    }
  };
  for (const arquivo of arquivos) {
    if (/(?:^|\/)package\.json$/.test(arquivo.caminho)) {
      try {
        const pacote = JSON.parse(arquivo.texto) as Record<string, unknown>;
        for (const campo of ["dependencies", "devDependencies", "optionalDependencies"]) {
          const lista = pacote[campo];
          if (typeof lista !== "object" || lista === null) continue;
          for (const nome of Object.keys(lista)) {
            anotar(nome, arquivo, Math.max(0, arquivo.texto.indexOf(`"${nome}"`)));
          }
        }
      } catch {
        // package.json inválido não é assunto desta verificação.
      }
    } else if (/(?:^|\/)(?:deno\.jsonc?|import_map\.json)$/.test(arquivo.caminho)) {
      for (const m of arquivo.texto.matchAll(/"((?:npm:|jsr:|https?:)[^"]+)"/g)) {
        const nome = nomeDoPacote(m[1] ?? "");
        if (nome) anotar(nome, arquivo, m.index);
      }
    } else if (CODIGO.test(arquivo.caminho)) {
      const imports =
        /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)["'`]([^"'`\n]+)["'`]/gm;
      for (const m of arquivo.texto.matchAll(imports)) {
        const nome = nomeDoPacote(m[1] ?? "");
        if (nome) anotar(nome, arquivo, m.index);
      }
    }
  }
  return achadas;
}

const IDENTIFICADOR = String.raw`(?:"[^"]+"|[A-Za-z_][\w$]*)`;
const NAO_E_COLUNA = new Set([
  "constraint",
  "primary",
  "unique",
  "foreign",
  "check",
  "exclude",
  "like",
  "partition",
]);

const sem = (identificador: string) => identificador.replace(/\s|"/g, "").toLowerCase();

/**
 * Colunas definidas nas migrações, com a tabela em que aparecem. Olha só
 * dentro de create table e alter table ... add, então parâmetro de função e
 * coluna citada num índice não contam.
 */
export function colunasDasMigracoes(
  arquivos: ArquivoDoProjeto[],
): { tabela: string; coluna: string; arquivo: string; linha: number }[] {
  const colunas: { tabela: string; coluna: string; arquivo: string; linha: number }[] = [];
  const comando = new RegExp(
    String.raw`^(?:create\s+(?:(?:global|local)\s+)?(?:temp\s+|temporary\s+|unlogged\s+)?table|alter\s+table)\s+(?:if\s+(?:not\s+)?exists\s+)?(?:only\s+)?(${IDENTIFICADOR}(?:\s*\.\s*${IDENTIFICADOR})?)`,
    "i",
  );
  const definicao = new RegExp(
    String.raw`(?:[(,]|\badd\s+(?:column\s+)?(?:if\s+not\s+exists\s+)?)\s*(${IDENTIFICADOR})\s+${IDENTIFICADOR}`,
    "gi",
  );
  for (const migracao of lerMigracoes(arquivos)) {
    const limpo = apagarComentariosETextos(migracao.texto);
    let inicio = 0;
    for (const trecho of limpo.split(";")) {
      const deslocamento = inicio + (trecho.length - trecho.trimStart().length);
      inicio += trecho.length + 1;
      const texto = trecho.trim();
      const tabela = comando.exec(texto);
      if (!tabela) continue;
      const nome = sem(tabela[1] ?? "");
      const resto = texto.slice(tabela[0].length);
      for (const m of resto.matchAll(definicao)) {
        const coluna = sem(m[1] ?? "");
        if (NAO_E_COLUNA.has(coluna)) continue;
        const posicao = deslocamento + tabela[0].length + m.index + m[0].indexOf(m[1] ?? "");
        colunas.push({
          tabela: nome.includes(".") ? nome : `public.${nome}`,
          coluna,
          arquivo: migracao.caminho,
          linha: linhaDe(migracao.texto, posicao),
        });
      }
    }
  }
  return colunas;
}

function tabelasDasMigracoes(
  arquivos: ArquivoDoProjeto[],
): { tabela: string; arquivo: string; linha: number }[] {
  const criar = new RegExp(
    String.raw`\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?(?:${IDENTIFICADOR}\s*\.\s*)?(${IDENTIFICADOR})`,
    "gi",
  );
  return lerMigracoes(arquivos).flatMap((migracao) =>
    [...apagarComentariosETextos(migracao.texto).matchAll(criar)].map((m) => ({
      tabela: (m[1] ?? "").replace(/"/g, "").toLowerCase(),
      arquivo: migracao.caminho,
      linha: linhaDe(migracao.texto, m.index),
    })),
  );
}

const resumir = (trecho: string) => {
  const uma = trecho
    .replace(/\s+/g, " ")
    .replace(/\s*\($/, "")
    .trim();
  return uma.length > 60 ? `${uma.slice(0, 57)}...` : uma;
};

export function procurarSinais(arquivos: ArquivoDoProjeto[]): Sinal[] {
  const migracoes = new Set(lerMigracoes(arquivos).map((m) => m.caminho));
  const codigo = arquivos.filter((a) => CODIGO.test(a.caminho) && !migracoes.has(a.caminho));
  const pacotes = dependencias(arquivos);
  const colunas = colunasDasMigracoes(arquivos);
  const tabelas = tabelasDasMigracoes(arquivos);
  const sinais: Sinal[] = [];

  for (const regra of REGRAS) {
    const { pergunta, sugestao, descricao } = regra;
    const anotar = (arquivo: string, linha: number, trecho: string) =>
      sinais.push({
        pergunta,
        sugestao,
        arquivo,
        linha,
        evidencia: `${descricao} (${resumir(trecho)})`,
      });

    if (regra.dependencias) {
      for (const [nome, onde] of pacotes) {
        if (regra.dependencias.test(nome)) anotar(onde.arquivo, onde.linha, nome);
      }
    }
    if (regra.codigo) {
      const padrao = new RegExp(regra.codigo.source, `${regra.codigo.flags.replace("g", "")}g`);
      for (const arquivo of codigo) {
        for (const m of arquivo.texto.matchAll(padrao)) {
          anotar(arquivo.caminho, linhaDe(arquivo.texto, m.index), m[0]);
        }
      }
    }
    if (regra.migracao) {
      const padrao = new RegExp(regra.migracao.source, `${regra.migracao.flags.replace("g", "")}g`);
      for (const migracao of lerMigracoes(arquivos)) {
        const limpo = apagarComentariosETextos(migracao.texto);
        for (const m of limpo.matchAll(padrao)) {
          anotar(migracao.caminho, linhaDe(migracao.texto, m.index), m[0]);
        }
      }
    }
    if (regra.colunas) {
      for (const c of colunas) {
        if (regra.colunas.test(c.coluna)) anotar(c.arquivo, c.linha, `${c.tabela}.${c.coluna}`);
      }
    }
    if (regra.tabelas) {
      for (const t of tabelas) {
        if (regra.tabelas.test(t.tabela)) anotar(t.arquivo, t.linha, t.tabela);
      }
    }
  }
  return sinais;
}
