# Why Alinhavo exists

[Leia em português](../fundamentacao.md)

This text explains the reasoning behind the project and the research it relies on. The central idea fits in one sentence: in apps built with AI by people who are not specialists, security fails less because of the AI's limits and more because of rules nobody stated. Asking for those rules in plain language, handing them to the tool based on recognized standards and checking them with tests before publishing makes these apps less vulnerable.

It is worth saying right away what the thesis does not claim. It doesn't say that the app becomes secure. It says that the app becomes less vulnerable and meets minimum requirements that can be checked. That difference shows up throughout the tool, which never displays a "secure" badge.

The argument has six premises.

## 1. AI-generated code is often insecure, and this is not fixing itself

In 2022, Pearce and colleagues asked GitHub Copilot to complete 89 scenarios tied to the most dangerous weaknesses in the CWE catalog, and about 40% of the 1,689 generated programs were vulnerable. Three years later, Veracode tested more than 100 models on 80 tasks and found vulnerabilities in 45% of the answers, with no improvement over time or with larger models. In 2026, the SusVibes benchmark, presented at ICML, showed coding agents solving 57% of real tasks, but with only 11.8% of the solutions being secure.

The study closest to Alinhavo's audience is the one by Deng, Fan and Meng (2026), which analyzed 200 published apps built with Claude Code or Lovable. 91% of them had at least one vulnerability, and 65.77% of the flaws were critical or high. In their experiment, switching to a more capable model did not reduce the flaws. If the solution were to wait for better models, this project would make no sense.

## 2. People who build with AI trust it too much and can't evaluate what they got

In the experiment by Perry and colleagues (ACM CCS 2023), people who had an AI assistant wrote insecure code more often in four out of five tasks and, even so, were more likely to believe they had written something secure. This matches what Parasuraman and Manzey (2010) call automation bias: people tend to accept the output of an automated system without checking it, and training or instructions are not enough to prevent it.

A 2026 survey of 162 people who program with AI found the same pattern. Everyone knows that AI code carries risks, but only those with experience can evaluate and verify it. People with no programming background were the only group that reported never checking the code before using it.

The consequence for the project is direct: a tool that depends on the person reading and judging code fails exactly with those who need it most. That is why Alinhavo asks about the business, which the person knows how to answer, and checks automatically, without depending on their judgment.

## 3. The main failure is a rule nobody stated

In the study by Deng, Fan and Meng, the largest cause of vulnerability was hidden security rules, with 658 of 1,186 cases (55.5%). These are necessary requirements that were not in the request. Some are technical, like validating on the server. Others are business rules, like "each customer only sees their own bookings": the person who asked for the app knew it but didn't say it, and the AI had no way to guess.

This is not a new problem. The SQUARE methodology, from Carnegie Mellon's Software Engineering Institute (Mead and Stehney, 2005), starts from the observation that requirements engineering pays little attention to security. Sindre and Opdahl (2005) proposed misuse cases, which describe security requirements as things the system must not allow. "Signed in as Ana, opening Bruno's booking has to fail" is exactly that, in everyday language, and it is the format Alinhavo's interview generates.

## 4. Telling the AI what to do is not enough, it has to be checked

Stating the rules is necessary, but not sufficient. In the mitigation experiment by Deng, Fan and Meng, no instruction brought the flaws down to zero, and a request full of technical detail even made the result worse (from 25.7% to 45.7% of runs with a flaw). In 90 of the 434 runs with a flaw (20.7%), the agent showed that it knew about the risk and delivered the insecure code anyway, sometimes with nothing more than a warning comment. In SusVibes, adding hints about vulnerabilities to the request didn't solve it either.

If neither the AI nor the person checks reliably, the check has to be automatic and external to both. That is why every Alinhavo requirement comes with a way to verify it, and the standard it relies on, OWASP ASVS, has "verification" in its own name.

## 5. Business questions, protective defaults and ready-made help work for lay people

Three different fields point to the same design. From survey methodology comes the model by Tourangeau, Rips and Rasinski (2000): to answer, a person has to understand the question, recall the information, judge and choose. "Do you need RLS?" fails at the very first step. "Does each customer have data that others can't see?" gets through all of them. Krosnick (1991) showed that hard questions lead to "good enough" answers, which justifies an interview that is short, concrete and full of examples.

From behavioral economics comes the power of defaults, in the classic study by Johnson and Goldstein (2003) on organ donation, with the known caveat that the real effect is smaller than the chart suggests. In Alinhavo, "I'm not sure" counts as the most protective answer, and a test guarantees it.

From developer-centered security come Green and Smith (2016), who argue for tools made for people who are not specialists, and Acar and colleagues (2016), who showed the dilemma the project tries to solve: official documentation leads to more secure code but is hard to use, while informal sources are easy but lead to insecure code. Ready-made rules with a visible source combine the two.

## 6. In Brazil, the law already requires security from the design stage

Alinhavo was born in Brazil, so its legal basis is the LGPD, the country's general data protection law. Article 46 requires anyone who processes personal data to adopt security measures, and its second paragraph says they must be observed from the design stage of the product or service. It is the idea of privacy by design, from Ann Cavoukian, which the Brazilian federal government uses as the basis of its guides. Other laws follow the same idea, such as article 25 of the European GDPR, on data protection by design and by default.

The design stage of an app built with AI is the moment when the person writes the request. The interview happens right there, before the code. Besides helping to build a less vulnerable app, Alinhavo helps to meet a legal obligation that few people who build with AI know about.

## An argument that was left out

Many people defend early security by saying that fixing things early is cheaper. Menzies and colleagues (2017) analyzed 171 projects and found no evidence that fixing later always costs more, so that argument is not here. The thesis rests on something else: a rule nobody stated can't be found later by any tool, and the law requires security from the start.

## Limits of the evidence

The study by Deng, Fan and Meng and the 2026 survey are still preprints, without peer review, and the Veracode report comes from a company that sells security tools. The central premises, however, also rest on peer-reviewed work, such as that of Pearce, Perry, Acar, Parasuraman and SusVibes. The next step is to produce our own evidence: comparing apps generated from the same request with no rules, with a generic security prompt and with Alinhavo's requirements, and publishing the method and the results.

## References

Peer-reviewed papers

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

Book

- Tourangeau, R.; Rips, L. J.; Rasinski, K. The Psychology of Survey Response. Cambridge University Press, 2000.

Preprints

- Deng, J.; Fan, Z.; Meng, R. Understanding the (In)Security of Vibe-Coded Applications. arXiv 2606.23130, version 4, 2026. https://arxiv.org/abs/2606.23130
- From Prompting to Verification: How Experience Shapes Vibe Coding Practices. arXiv 2605.24521, 2026. https://arxiv.org/abs/2605.24521

Laws, standards and guides

- Brazil. Law 13,709/2018 (LGPD), art. 46, § 2 (in Portuguese). https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/L13709.htm
- Secretaria de Governo Digital (Brazil's Digital Government Secretariat). Guia sobre Privacidade desde a Concepção e por Padrão (in Portuguese).
- OWASP Application Security Verification Standard 5.0. https://owasp.org/projects/asvs
- CISA et al. Shifting the Balance of Cybersecurity Risk: Principles and Approaches for Security-by-Design and -Default, 2023.
- Cavoukian, A. Privacy by Design: The 7 Foundational Principles.

Industry report

- Veracode. 2025 GenAI Code Security Report.
