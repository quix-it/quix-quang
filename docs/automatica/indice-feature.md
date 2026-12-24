# Indice delle feature

Repo: `quix-quang` — branch di integrazione `quang22` — baseline `2ff8c3f9`.

Libreria Angular `quang` (`projects/quang/`, pubblicata a entry point secondari `quang/<area>`) più
l'applicazione dimostrativa `projects/playground/`.

| Voce | Tipo | Path posseduti | Scheda | Documentata a |
|---|---|---|---|---|
| Configurazione Quang | feature | `projects/quang/index.ts` | `features/configurazione-quang.md` | `68c44102` |
| Autenticazione | feature | `projects/quang/auth/` | `features/autenticazione.md` | `68c44102` |
| Autocomplete | feature | `projects/quang/components/autocomplete/` | `features/autocomplete.md` | `c4b11632` |
| Checkbox | feature | `projects/quang/components/checkbox/` | `features/checkbox.md` | `6252424` |
| Date | feature | `projects/quang/components/date/` | `features/date.md` | `892aa4e6` |
| Input | feature | `projects/quang/components/input/` | `features/input.md` | `6252424` |
| Paginator | feature | `projects/quang/components/paginator/` | `features/paginator.md` | `6252424` |
| Radio group | feature | `projects/quang/components/radio-group/` | `features/radio-group.md` | `6252424` |
| Select | feature | `projects/quang/components/select/` | `features/select.md` | `1b6846b3` |
| Table | feature | `projects/quang/components/table/` | `features/table.md` | `73b42ce6` |
| Tabs | feature | `projects/quang/components/tabs/` | `features/tabs.md` | `863dcdd` |
| Wysiwyg | feature | `projects/quang/components/wysiwyg/` | `features/wysiwyg.md` | `c4b11632` |
| Conversione e download | feature | `projects/quang/data-handling/` | `features/conversione-e-download.md` | `6252424` |
| Osservazione del ridimensionamento | feature | `projects/quang/device/` | `features/osservazione-ridimensionamento.md` | `6252424` |
| Form e validatori | feature | `projects/quang/forms/` | `features/form-e-validatori.md` | `6252424` |
| Loader | feature | `projects/quang/loader/` | `features/loader.md` | `6252424` |
| Modal | feature | `projects/quang/overlay/modal/` | `features/modal.md` | `6252424` |
| Popover | feature | `projects/quang/overlay/popover/` | `features/popover.md` | `6252424` |
| Toast | feature | `projects/quang/overlay/toast/` | `features/toast.md` | `6252424` |
| Tooltip | feature | `projects/quang/overlay/tooltip/` | `features/tooltip.md` | `6252424` |
| Traduzioni | feature | `projects/quang/translation/` | `features/traduzioni.md` | `6252424` |
| Playground | feature | `projects/playground/` | `features/playground.md` | `73b42ce6` |
| Base dei componenti | condiviso | `projects/quang/components/shared/` | `condivisi/base-componenti.md` | `73b42ce6` |
| Base degli overlay | condiviso | `projects/quang/overlay/shared/`, `projects/quang/overlay/global-overlay.scss` | `condivisi/base-overlay.md` | `6252424` |
| Utility per interceptor | condiviso | `projects/quang/shared/` | `condivisi/utility-interceptor.md` | `6252424` |

I tre `condiviso` sono tali perché non hanno un ingresso proprio per chi usa la libreria e almeno due
feature ne dipendono: `components/shared/` è importato da nove componenti, `overlay/shared/` da
popover e tooltip, `shared/` dagli interceptor di `auth` e `loader`.

`projects/quang/networking/` contiene solo un `.gitkeep`: è un'area predisposta e ancora vuota, senza
codice da documentare. Diventerà una voce quando avrà del codice.

## Processi e ricette

| Nome | Tipo | Path attraversati | Scheda | Documentata a |
|---|---|---|---|---|
| Aggiungere o estendere un componente con la sua showcase | ricetta | `projects/quang/components/autocomplete/`, `projects/quang/components/checkbox/`, `projects/quang/components/date/`, `projects/quang/components/input/`, `projects/quang/components/paginator/`, `projects/quang/components/radio-group/`, `projects/quang/components/select/`, `projects/quang/components/table/`, `projects/quang/components/tabs/`, `projects/quang/components/wysiwyg/`, `projects/playground/` | `ricette/componente-e-showcase.md` | `892aa4e6` |

## Non documentabile

`package.json`, `package-lock.json`, `pnpm-lock.yaml`, `angular.json`, `tsconfig*.json`,
`eslint.config.mjs`, `vite.config.ts`, `vitest*.config.ts`, `playwright.config.ts`,
`openapitools.json`, `Dockerfile`, `default.conf`, `Gemfile`, `Gemfile.lock`, `fastlane/`,
`.github/`, `.vscode/`, `scripts/`, `docs/`, `**/node_modules/`, `**/dist/`, `**/.angular/`,
`**/coverage/`, `**/test-results/`, `**/ng-package.json`, `**/package.json`,
`.commitlintrc.json`, `.editorconfig`, `.gitignore`, `.lintstagedrc.json`, `.prettierignore`,
`.prettierrc`, `projects/quang/test-setup.ts`, `**/.gitkeep`, `CHANGELOG.md`, `**/README*.md`,
`mise.toml`, `pnpm-workspace.yaml`, `.husky/`, `.claude/`, `projects/quang/eslint.config.mjs`,
`projects/quang/architecture.spec.ts`, `projects/quang/tsconfig*.json`, `CLAUDE.md`
