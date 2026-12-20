# alinhavo

Command line of [Alinhavo](https://github.com/davicorr3a/alinhavo), which helps people who build web apps with AI define and check the app's minimum security requirements.

Em português: [README.pt-BR.md](https://github.com/davicorr3a/alinhavo/blob/main/packages/cli/README.pt-BR.md).

The path starts with the interview, at [usealinhavo.vercel.app/en](https://usealinhavo.vercel.app/en/). At the end, the site shows a command with a code that holds your answers. From there on, everything happens in the project folder:

```bash
npx alinhavo init <code>                   # saves the answers to seguranca.json
npx alinhavo init <code> --format agents   # and also the rules to AGENTS.md
npx alinhavo check                         # checks the project against the requirements
npx alinhavo review                        # goes through what can only be checked by hand
npx alinhavo report                        # writes SECURITY-REPORT.md
```

`--format` accepts `agents`, `claude`, `cursor` and `skill`, depending on the file your AI tool reads.

`check` reads the project files looking for exposed secret keys, tables without Row Level Security, columns that store card numbers, open Firebase rules and Next.js versions affected by CVE-2025-29927. In Supabase projects, it also runs the access tests against the local database, which has to be up (`npx supabase start`, which uses Docker). It also points out interview answers that the code contradicts. Each failure comes with a request ready to paste into your AI tool, and the command exits with an error when something fails, which makes it work in CI.

None of this says that the app is secure. The check covers a set of minimum requirements and lists what was left out.

The messages follow the language of the interview. To change it for one command, use `--lang en` or `--lang pt`. The commands also answer to their Portuguese names: `verificar`, `roteiro` and `relatorio`.

It needs Node 22.12 or newer. The full manual, with the interview and the GitHub Action, is in [docs/en/manual.md](https://github.com/davicorr3a/alinhavo/blob/main/docs/en/manual.md).

## License

The code is MIT. The rule base that ships inside the package (`dist/regras`) derives from OWASP ASVS and is distributed under CC BY-SA 4.0, with the text of the license in `dist/regras/LICENSE`.
