# Por que o Alinhavo existe

[Read in English](en/rationale.md)

Este texto explica o raciocínio por trás do projeto e as pesquisas em que ele se apoia. A ideia central cabe numa frase: em apps feitos com IA por quem não é especialista, a segurança falha menos por limitação da IA e mais por regras que ninguém declarou. Perguntar essas regras em linguagem simples, entregá-las à ferramenta com base em padrões reconhecidos e conferi-las com testes antes de publicar deixa esses apps menos vulneráveis.

Vale dizer logo o que a tese não afirma. Ela não diz que o app fica seguro. Diz que ele fica menos vulnerável e que cumpre requisitos mínimos que dá para conferir. Essa diferença aparece em toda a ferramenta, que nunca mostra um selo de "seguro".

O argumento tem seis premissas.

## 1. O código gerado por IA é inseguro com frequência, e isso não está se resolvendo sozinho

Em 2022, Pearce e colegas pediram ao GitHub Copilot que completasse 89 cenários ligados às falhas mais perigosas do catálogo CWE, e cerca de 40% dos 1.689 programas gerados eram vulneráveis. Três anos depois, a Veracode testou mais de 100 modelos em 80 tarefas e encontrou vulnerabilidade em 45% das respostas, sem melhora com o tempo nem com modelos maiores. Em 2026, o benchmark SusVibes, apresentado na ICML, mostrou agentes de programação resolvendo 57% das tarefas reais, mas com só 11,8% das soluções seguras.

O estudo mais próximo do público do Alinhavo é o de Deng, Fan e Meng (2026), que analisou 200 apps publicados, feitos com Claude Code ou Lovable. Em 91% deles havia ao menos uma vulnerabilidade, e 65,77% das falhas eram críticas ou altas. No experimento deles, trocar o modelo por um mais capaz não reduziu as falhas. Se a solução fosse esperar modelos melhores, este projeto não faria sentido.

## 2. Quem constrói com IA confia demais e não consegue avaliar o que recebeu

No experimento de Perry e colegas (ACM CCS 2023), quem tinha um assistente de IA escreveu código inseguro com mais frequência em quatro de cinco tarefas e, mesmo assim, acreditava mais ter feito algo seguro. Isso conversa com o que Parasuraman e Manzey (2010) chamam de viés de automação: as pessoas tendem a aceitar a saída de um sistema automático sem conferir, e treino ou instruções não bastam para evitar.

Um levantamento de 2026 com 162 pessoas que programam com IA encontrou o mesmo padrão. Todo mundo sabe que o código da IA tem riscos, mas só quem tem experiência consegue avaliar e verificar. Pessoas sem formação em programação foram o único grupo que disse nunca conferir o código antes de usar.

A consequência para o projeto é direta: uma ferramenta que depende de a pessoa ler e julgar código falha justamente com quem mais precisa dela. Por isso o Alinhavo pergunta sobre o negócio, que a pessoa sabe responder, e confere de forma automática, sem depender do julgamento dela.

## 3. A falha principal é uma regra que ninguém declarou

No estudo de Deng, Fan e Meng, a maior causa de vulnerabilidade foram regras de segurança ocultas, com 658 de 1.186 casos (55,5%). São requisitos necessários que não estavam no pedido. Alguns são técnicos, como validar no servidor. Outros são regras do negócio, como "cada cliente só vê os próprios agendamentos": quem pediu o app sabia, mas não disse, e a IA não tinha como adivinhar.

Esse não é um problema novo. A metodologia SQUARE, do Software Engineering Institute da Carnegie Mellon (Mead e Stehney, 2005), parte da constatação de que a engenharia de requisitos dá pouca atenção à segurança. Sindre e Opdahl (2005) propuseram os casos de mau uso, que descrevem requisitos de segurança como coisas que o sistema não deve permitir. "Logado como Ana, abrir o agendamento do Bruno tem que falhar" é exatamente isso, em linguagem comum, e é o formato que a entrevista do Alinhavo gera.

## 4. Dizer à IA o que fazer não basta, é preciso conferir

Declarar as regras é necessário, mas não suficiente. No experimento de mitigação de Deng, Fan e Meng, nenhuma instrução zerou as falhas, e um pedido cheio de detalhes técnicos chegou a piorar o resultado (de 25,7% para 45,7% de execuções com falha). Em 90 das 434 execuções com falha (20,7%), o agente mostrou saber do risco e entregou o código inseguro mesmo assim, às vezes só com um comentário de aviso. No SusVibes, acrescentar dicas sobre vulnerabilidades ao pedido também não resolveu.

Se nem a IA nem a pessoa conferem de forma confiável, a conferência precisa ser automática e externa às duas. Por isso cada requisito do Alinhavo vem com um jeito de ser verificado, e o padrão em que ele se apoia, o OWASP ASVS, tem "verificação" no próprio nome.

## 5. Perguntas de negócio, padrões seguros e ajuda pronta funcionam para leigos

Três áreas diferentes apontam para o mesmo desenho. Da metodologia de questionários vem o modelo de Tourangeau, Rips e Rasinski (2000): para responder, a pessoa precisa entender a pergunta, lembrar a informação, julgar e escolher. "Você precisa de RLS?" falha logo no começo. "Cada cliente tem dados que outros não podem ver?" passa por todas as etapas. Krosnick (1991) mostrou que perguntas difíceis levam a respostas "boas o suficiente", o que justifica uma entrevista curta, concreta e com exemplos.

Da economia comportamental vem o poder do padrão, no estudo clássico de Johnson e Goldstein (2003) sobre doação de órgãos, com a ressalva conhecida de que o efeito real é menor do que o gráfico sugere. No Alinhavo, "Não sei" vale como a resposta mais protetora, e isso é garantido por teste.

Da segurança centrada no desenvolvedor vêm Green e Smith (2016), que defendem ferramentas feitas para quem não é especialista, e Acar e colegas (2016), que mostraram o dilema que o projeto tenta resolver: a documentação oficial leva a código mais seguro, mas é difícil de usar, e as fontes informais são fáceis, mas levam a código inseguro. Regras prontas com a fonte visível juntam as duas coisas.

## 6. No Brasil, a lei já exige segurança desde a concepção

O art. 46 da LGPD obriga quem trata dados pessoais a adotar medidas de segurança, e o § 2º diz que elas devem ser observadas desde a fase de concepção do produto ou do serviço. É a ideia de privacidade desde a concepção, de Ann Cavoukian, que o governo federal usa como base dos seus guias.

A fase de concepção de um app feito com IA é o momento em que a pessoa escreve o pedido. A entrevista acontece exatamente aí, antes do código. Além de ajudar a fazer um app menos vulnerável, o Alinhavo ajuda a cumprir uma obrigação legal que quase ninguém que programa com IA conhece.

## Um argumento que ficou de fora

Muita gente defende segurança no começo dizendo que corrigir cedo sai mais barato. Menzies e colegas (2017) analisaram 171 projetos e não encontraram evidência de que corrigir depois custe sempre mais, então esse argumento não está aqui. A tese se apoia em outra coisa: uma regra que ninguém declarou não é encontrada depois por nenhuma ferramenta, e a lei exige a segurança desde o início.

## Limites da evidência

O estudo de Deng, Fan e Meng e o levantamento de 2026 ainda são pré-publicações, sem revisão por pares, e o relatório da Veracode vem de uma empresa que vende ferramentas de segurança. As premissas centrais, porém, também se apoiam em trabalhos revisados, como os de Pearce, Perry, Acar, Parasuraman e o SusVibes. A próxima etapa é produzir evidência própria: comparar apps gerados a partir do mesmo pedido sem nenhuma regra, com um prompt genérico de segurança e com os requisitos do Alinhavo, e publicar o método e os resultados.

## Referências

Artigos revisados por pares

- Acar, Y. et al. You Get Where You're Looking For: The Impact of Information Sources on Code Security. IEEE S&P, 2016.
- Green, M.; Smith, M. Developers are Not the Enemy! The Need for Usable Security APIs. IEEE Security & Privacy, 2016.
- Johnson, E. J.; Goldstein, D. Do Defaults Save Lives? Science, v. 302, 2003.
- Krosnick, J. A. Response strategies for coping with the cognitive demands of attitude measures in surveys. Applied Cognitive Psychology, v. 5, n. 3, 1991.
- Mead, N. R.; Stehney, T. Security Quality Requirements Engineering (SQUARE) Methodology. SESS, 2005.
- Menzies, T. et al. Are delayed issues harder to resolve? Revisiting cost-to-fix of defects throughout the lifecycle. Empirical Software Engineering, v. 22, 2017. https://arxiv.org/abs/1609.04886
- Parasuraman, R.; Manzey, D. Complacency and Bias in Human Use of Automation: An Attentional Integration. Human Factors, v. 52, n. 3, 2010.
- Pearce, H. et al. Asleep at the Keyboard? Assessing the Security of GitHub Copilot's Code Contributions. IEEE S&P, 2022. https://arxiv.org/abs/2108.09293
- Perry, N. et al. Do Users Write More Insecure Code with AI Assistants? ACM CCS, 2023. https://arxiv.org/abs/2211.03622
- Sindre, G.; Opdahl, A. L. Eliciting security requirements with misuse cases. Requirements Engineering, v. 10, n. 1, 2005.
- SusVibes: Is Vibe Coding Safe? Benchmarking Vulnerability of Agent-Generated Code in Real-World Tasks. ICML, 2026. https://icml.cc/virtual/2026/poster/61427

Livro

- Tourangeau, R.; Rips, L. J.; Rasinski, K. The Psychology of Survey Response. Cambridge University Press, 2000.

Pré-publicações

- Deng, J.; Fan, Z.; Meng, R. Understanding the (In)Security of Vibe-Coded Applications. arXiv 2606.23130, versão 4, 2026. https://arxiv.org/abs/2606.23130
- From Prompting to Verification: How Experience Shapes Vibe Coding Practices. arXiv 2605.24521, 2026. https://arxiv.org/abs/2605.24521

Leis, normas e guias

- Brasil. Lei nº 13.709/2018 (LGPD), art. 46, § 2º. https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/L13709.htm
- Secretaria de Governo Digital. Guia sobre Privacidade desde a Concepção e por Padrão.
- OWASP Application Security Verification Standard 5.0. https://owasp.org/projects/asvs
- CISA et al. Shifting the Balance of Cybersecurity Risk: Principles and Approaches for Security-by-Design and -Default, 2023.
- Cavoukian, A. Privacy by Design: The 7 Foundational Principles.

Relatório da indústria

- Veracode. 2025 GenAI Code Security Report.
