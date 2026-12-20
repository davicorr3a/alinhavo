# User manual

[Leia em português](../manual.md)

This manual goes through the whole Alinhavo path with one example: a barbershop that wants an app for customers to book appointments, built in Lovable with Supabase. The path has two halves. Before building, you answer the interview and take the rules to the AI tool. Once the app exists, the check looks at whether it follows those rules.

![Alinhavo home page](images/home.png)

## What you need

For the interview, just the browser: it is at [usealinhavo.vercel.app/en](https://usealinhavo.vercel.app/en/). For the check in the terminal, Node 22.12 or newer. The command is on npm, so you only have to run `npx alinhavo` in the project folder, without installing anything first. The database access tests also need Docker, as the section about the check explains.

## The interview

There are 13 questions about the business, one per screen, with no technical terms. Some only show up depending on the previous answer: if you say the app has no accounts, you don't see the questions about signing in, and the interview drops to 9 questions. Every question accepts "I'm not sure". When in doubt, the rule is included, because checking one rule too many is cheaper than finding out later that one was missing.

While you answer, the "Your app's rules" panel grows. Each answer shows which rules it brought, and the bottom of the panel says how many still depend on the next questions.

![Interview on the third question, with the rules panel beside it](images/interview.png)

The answers don't leave the browser. They describe exactly where the app may be fragile, so there is no account, no server and no tracking cookie. What holds the answers is the page address, after the `#`. To come back later, save the link. The link at the top of each page switches between English and Portuguese and takes the answers along.

## The app's rules

At the end, each rule comes with the reason in plain language, the source (OWASP ASVS, CWE or LGPD, Brazil's data protection law) and how it will be checked. For the barbershop there are 20 rules: 6 critical, 9 important and 5 basic. Whoever answers "I'm not sure" to everything gets all 39 in the base.

![The barbershop's rules, separated by level](images/rules.png)

The rules with an id starting with `LGPD` were written from Brazilian law. Where the Portuguese text gives a legal deadline or age, the fix request in English asks the AI to follow the law that applies to the app's users. They haven't been mapped to the GDPR or any other law.

Alinhavo doesn't say the app is secure. It defines minimum requirements and, in the check, shows one by one what was checked, what failed and what still has to be checked.

## Taking the rules to your tool

The rules come out as a text written for the AI, in the format each tool reads: Lovable's Knowledge, the project instructions in Bolt, Cursor's rules, Claude Code's `CLAUDE.md` or the `AGENTS.md` of other agents. Pasted in the right place, the text applies to every request you make in the project, with no need to repeat it.

![Screen with the text for Lovable's Knowledge](images/export.png)

If the app already exists, paste the text the same way and ask the AI to review what is already done against the critical rules, one at a time.

## Saving the answers to the project

When the code is on your computer or on GitHub, run in the project folder the command the site shows at the end of the interview:

```console
$ npx alinhavo init eyJ2IjoiMjAyNi4xMiIsInIiOnsicHVibGljbyI6ImNsaWVudGVzIiwi...
Answers saved to seguranca.json. Your app has 20 requirements to meet.
```

The code is just the encoded answers. The command writes the file `seguranca.json` (*segurança* is Portuguese for security), which is what the check reads. It can go to the repository: it has no secrets, only the interview answers. Without the site, you can write the file by hand:

```json
{
  "versao": "2026.12",
  "idioma": "en",
  "respostas": {
    "publico": "clientes",
    "contas": "sim",
    "forma_de_entrar": "senha",
    "dados_de_cada_um": "nao",
    "papeis": "sim",
    "outros_negocios": "nao",
    "dados_pessoais": "sim",
    "dados_sensiveis": "nao",
    "pagamento": "nao",
    "arquivos": "nao",
    "texto_visivel": "nao",
    "formulario_aberto": "nao",
    "servicos_externos": "sim"
  }
}
```

The field names and the answer ids are in Portuguese in every project, so that the same file works in both languages. `idioma` is the language of the messages. The possible values of each answer are in [perguntas.yaml](../../packages/regras/perguntas/perguntas.yaml), with the English text in [its translation](../../packages/regras/traducoes/en/perguntas.yaml), and every question accepts `nao_sei` ("I'm not sure").

In Cursor, Claude Code and the agents that read `AGENTS.md`, the same command writes the rules to the file the tool reads, with no need to copy them from the site:

```console
$ npx alinhavo init eyJ2IjoiMjAyNi4xMiIsInIiOnsicHVibGljbyI6ImNsaWVudGVzIiwi... --format agents
Answers saved to seguranca.json. Your app has 20 requirements to meet.
Rules added to the end of AGENTS.md, between markers. What was already in the file was left as it was.
```

| Format | File |
| --- | --- |
| `agents` | `AGENTS.md` |
| `claude` | `CLAUDE.md` |
| `cursor` | `.cursor/rules/alinhavo.mdc` |
| `skill` | `.claude/skills/security-rules/SKILL.md` |

In `AGENTS.md` and `CLAUDE.md`, which usually hold other instructions for the project, the rules go between the comments `<!-- alinhavo:inicio ... -->` and `<!-- alinhavo:fim -->` (start and end). Running the command again, with new answers, replaces only that section. The Cursor and skill files hold only the rules and are replaced whole, unless there is already a file with the same name written by someone else: in that case the command stops without touching anything.

## Checking in the terminal

In the project folder:

```console
$ npx alinhavo check
[could not run]    AC-01    Each person only sees and changes their own records
[could not run]    AC-02    Permissions are checked on the server, not just on the screen
[failed]           AC-03    Every database table has access rules turned on
[not checked yet]  AC-04    People who haven't signed in can't read or write the data of those who have an account
[not checked yet]  AC-05    Roles are checked on the server, and nobody changes their own role
[checked]          SEG-01   No secret key is exposed in the browser or in the repository
[not checked yet]  AUT-01   Sign-in attempts with a wrong password are limited
...
[not checked yet]  SEG-03   Each key has only the permissions the app needs

1 problem in the code:

1. [AC-03] supabase/migrations/20261205005302_create_appointments_table.sql:27
   The table public.appointments is created here and no migration turns on Row Level Security for it.
   Request to paste into your AI tool:
   The table public.appointments, created in supabase/migrations/20261205005302_create_appointments_table.sql, has no Row Level Security, and with the app's public key anyone can read and delete what is in it. Create a new migration (don't edit the ones that already ran) with "alter table public.appointments enable row level security;" and with policies that allow only what each kind of visitor needs. A table with no policy at all stays closed, which is better than open.

Access tests could not run: The project has a supabase folder but no configuration file (supabase/config.toml or config.jsonc). Tools like Bolt don't include it. Run "supabase init" in the project folder, then "supabase start", and try again.

16 requirements still need to be checked by hand. Run "npx alinhavo review" to go through them.
```

This output is from a real app built in Bolt, with the Row Level Security of one table turned off on purpose. Each rule shows up with one of these statuses:

| Status | What it means |
| --- | --- |
| checked | The automatic check ran and found no problem |
| checked by hand | You marked it as done in the guided review |
| failed | It found a problem, which comes with the file, the line and the request to paste into your AI tool |
| to do | You marked it as not done in the guided review |
| could not run | The check was not able to run, for example with the database stopped. It doesn't count as a pass |
| not checked yet | It has no automatic check and hasn't been through the guided review yet |

When something fails, copy the request, paste it into your tool and run the check again. The command exits with an error whenever a rule fails, which you can use to block a deploy or a pull request. What you mark as to do in the review shows up in the list but doesn't make the command exit with an error.

The check has three parts that run together. The first only reads the project files and works on any computer. It looks for secret keys in variables that go to the browser (like `VITE_` and `NEXT_PUBLIC_`) or in files that go to the repository, tables created without Row Level Security in the migrations, Firebase rules open to anyone and Next.js versions affected by CVE-2025-29927. The second runs the access tests against the local Supabase database and needs it to be up (`npx supabase start`, which uses Docker). Without the database, the access rules show up as "could not run", and the first part works the same way.

The third part checks the answers themselves. If the interview says the app has no accounts and the code calls `supabase.auth.signInWithPassword`, the list of rules is incomplete, and checking an incomplete list is of no use. The check looks for these signs: sign-in, columns with personal or health data, packages for payment, email or artificial intelligence, file uploads, tables of comments and database policies that allow writing without signing in. When it finds one, it shows where, and which rules come in with the right answer:

```console
1 interview answer contradicted by the code, which leaves the list above incomplete:

1. Do people upload files in the app, like photos, documents or videos?
   Answer: No.
   The code suggests: Yes.
   src/pages/Profile.tsx:42, file upload (type="file")
   Correcting it adds 4 requirements: ARQ-01, ARQ-02, ARQ-03, ARQ-04.

If the code is right, update the answers. Questions that start to apply are left without an answer and count as "I'm not sure" until you redo the interview:
   npx alinhavo init eyJ2IjoiMjAyNi4xMiIsInIiOnsicHVibGljbyI6ImNsaWVudGVzIiwi...
If the code is wrong, remove what shouldn't be there and run the check again.
```

A contradicted answer makes the command exit with an error. It only shows up when correcting the answer brings new rules, so whoever answered "I'm not sure" never sees this warning. If the warning is wrong for your app, answer "I'm not sure" to that question: the list keeps the extra rules and the warning goes away.

## The database access tests

The critical access rules, like "each person only sees their own records", can only really be checked by trying: person A tries to read person B's booking and must not succeed. The AI tool itself writes these tests, from the request that comes with the rules. They are ordinary pgTAP tests, with a marker in the description that says what each one checks:

```sql
select is_empty(
  $$ select 1 from public.bookings where id = '...' $$,
  'alinhavo: bookings denied, Ana can''t see Bruno''s booking'
);
```

The check doesn't just trust that the test passes. It runs the tests two more times, once with the table's Row Level Security turned off and once without the policies, and checks that the tests that claim to block something start to fail. That way an empty test, written only to pass, gets caught. The details are in the [booking app example](../../exemplos/agendamento-supabase/README.en.md).

## The report

To have the result in a file, run in the project folder:

```console
$ npx alinhavo report
Report written to SECURITY-REPORT.md. Checked: 1. Checked by hand: 0. Failed: 1. To do: 1. Could not run: 2. Not checked yet: 15.
```

The command runs the same check and writes `SECURITY-REPORT.md`. It has the date of the check and the version of the rules, the count by status, the answers the code contradicts, the table with all of the app's requirements, what failed with the file, the line and the fix request, what still has to be checked with the way to check each rule by hand, and the interview answers. Like `check`, it never says the app is secure. The name is not `SECURITY.md` because GitHub uses that one for the vulnerability reporting policy.

Unlike `check`, `report` exits without an error even when a rule fails, because its job is to record. To block a deploy, use `check`. Before committing the report to a public repository, remember that it shows what failed and where.

## Checking on GitHub

The GitHub Action runs the same check on every change to the repository. It starts the Supabase database on GitHub itself, so the access tests also run there, and the commit gets a red mark when a rule fails. Create the file `.github/workflows/alinhavo.yml` in your project:

```yaml
name: Alinhavo
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: davicorr3a/alinhavo/packages/action@main
```

If the app is in a subfolder of the repository, give the folder with `with: { pasta: path/to/the/app }` (*pasta* is Portuguese for folder). On GitHub, a check that could not run also fails, so that a database that didn't start never turns into a green mark. Bolt projects, which come without the Supabase configuration file, work without changes: the Action creates the configuration just for that run.

## The guided review

Some of the rules depend on looking at the settings or using the app, like the limit on sign-in attempts or the privacy page. For those, the guided review tells you what to look at, rule by rule. When something is missing, it shows the request to paste into your AI tool.

In the terminal, run in the project folder:

```console
$ npx alinhavo review
16 requirements to check by hand. For each one, answer y (done), n (to do), s (skip) or q (quit). The answers are saved to seguranca.json.

[3/16] AUT-01. Sign-in attempts with a wrong password are limited (important)
Why: Without a limit, a bot tries thousands of passwords per minute, starting with the ones already leaked from other sites.
How to check: Checks that sign-in blocks or slows down after several wrong attempts, in the authentication settings or in a server function.
Is it done? (y/n/s/q) n
Request to paste into your AI tool:
   Limit sign-in attempts with a wrong password per account and per IP address, slowing down or blocking for a few minutes after a few failures. Use the platform's authentication limits (in Supabase, Auth > Rate Limits) instead of counting attempts in the browser.
```

Each answer is saved right away, with the date, to `seguranca.json`. You can stop halfway with `q` and continue later: next time, the review only goes through what hasn't been marked as done. To go through everything again, for example after a big change in the app, use `npx alinhavo review --all`. `init` keeps the marks when it saves new answers.

The marks show up in `check` and in the report, with the date. If the automatic check finds a problem in a requirement marked as done, the problem wins.

On the site, the same review is on the last screen. There, as in the interview, the marks stay only in your browser.

![Guided review with two rules checked and one marked as to do](images/review.png)

## Language

The messages follow the language of the interview, which is stored in `seguranca.json`. To change it for a single command, use `--lang en` or `--lang pt`. Every command also answers to its Portuguese name: `verificar` (check), `roteiro` (review) and `relatorio` (report).
