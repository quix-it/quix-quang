# Aggiungere o estendere un componente con la sua showcase

## Quando serve

Si aggiunge un componente a `quang/components/`, o un input a uno esistente, e lo si vuole vedere
nel playground: una pagina «showcase» con esempi eseguibili, il codice da copiare e il README del
componente in inglese e in italiano. Vale anche quando si porta un componente che aveva solo la
vecchia pagina di test alla showcase.

## File da toccare

Nell'ordine, con `<nome>` il nome della cartella del componente:

1. Il componente, `projects/quang/components/<nome>/`: `<nome>.component.ts`, `.html`, `.scss`,
   lo spec `<nome>.component.spec.ts` e, se il template cambia, `__snapshots__/`. Per un campo di form,
   anche `<nome>.signal-forms.spec.ts` (vedi Convenzioni); per un comportamento che dipende da
   stili calcolati, layout o dalla transizione di un overlay, `<nome>.browser.spec.ts` (vedi
   Convenzioni). Per un componente
   nuovo anche `index.ts` (`export * from './<nome>.component'`) e `ng-package.json`.
2. I README del componente, `projects/quang/components/<nome>/README.md` e `README-it.md`.
3. Gli esempi, `projects/playground/src/app/pages/components-test-pages/<nome>-test/examples/`: un
   file `<nome>-<caso>-example.component.ts` per esempio e `index.ts` che li riesporta.
4. La showcase, `.../<nome>-test/showcase/<nome>-showcase.component.{ts,html,scss}`.
5. Le rotte, `.../components-test-pages/components-test-pages.routes.ts`.
6. Le traduzioni del playground, `projects/playground/src/assets/i18n/en.json` e `it.json`.
7. Per un componente nuovo, la voce di menu in `projects/playground/src/app/core/menu/menuList.ts`.

## Passi

1. Nel componente, il nuovo comportamento è un `input()` o un `output()` del componente, che estende
   la base comune (vedi [Base dei componenti](../condivisi/base-componenti.md)); un enum che
   l'input accetta sta nello stesso file del componente e va esposto al template come proprietà
   `protected` (così fa `TabsOrientation` in `tabs.component.ts`). L'`index.ts` della cartella
   riesporta tutto il file, quindi l'enum arriva a `quang/components/<nome>` senza altre righe.
2. Un componente nuovo prende un `ng-package.json` con `entryFile: index.ts`, come
   `projects/quang/components/tabs/ng-package.json`: è quello che lo pubblica come entry point
   secondario `quang/components/<nome>`.
3. Documenta l'input in `README.md` e in `README-it.md`, con gli stessi esempi.
4. Scrivi l'esempio in `examples/`: un componente standalone con il template inline, più due
   costanti stringa `<NOME>_<CASO>_TS` e `<NOME>_<CASO>_HTML` che riportano il codice da mostrare.
   Riesportali tutti e tre da `examples/index.ts`.
5. Nella showcase importa l'esempio e le due costanti, assegnale a proprietà `protected` e aggiungi
   una `div.example-section` con un `id` e un `playground-example-viewer` (`title`, `description`,
   `tsCode`, `htmlCode`) che contiene l'esempio; aggiungi la voce all'indice della pagina
   (`nav.showcase-toc`, che scorre all'`id` con `scrollTo`). In fondo, `playground-component-documentation`
   con `readmeOnly` e il path del README scelto dalla lingua attiva.
6. Una showcase nuova va su `components/<nome>` in `components-test-pages.routes.ts`; la vecchia
   pagina di test, se c'è, scende a `components/<nome>/test`.
7. Aggiungi le chiavi `title.components.<nome>`, `examples.<nome>.*` e, per un componente nuovo,
   `menu.components.<nome>` in `en.json` e in `it.json`.

## Convenzioni

- **Le costanti `_TS` e `_HTML` sono copie a mano del codice dell'esempio**, non lo leggono: un
  esempio cambiato senza ritoccarle mostra nel playground codice diverso da quello che gira.
- **Il README arriva al playground da `scripts/copy-readme.js`**, che gira prima di
  `start:playground`, `build:playground` e `deploy:git` e copia ogni file con `readme` nel nome
  sotto `projects/quang/` in `projects/playground/src/assets/docs/`, rinominato
  `<cartella><resto del nome senza README>.md`: `README.md` diventa `<nome>.md`, `README-it.md`
  diventa `<nome>-it.md`, con `<nome>` la cartella del componente e non la rotta (la showcase su
  `components/toggle` legge `checkbox.md`). Il path che la showcase passa a `customReadmePath` deve seguire questo
  nome: le showcase esistenti chiedono `<nome>.it.md`, che lo script non produce (è nel registro
  delle osservazioni).
- **`en.json` e `it.json` del playground hanno le stesse chiavi**: una chiave in uno solo dei due
  mostra la chiave grezza nell'altra lingua.
- **Il template del componente ha snapshot**: lo spec di tabs confronta `container.innerHTML` con
  `__snapshots__/tabs.component.spec.ts.snap`, che va rigenerato quando il markup cambia.
- **Nello spec, un campo del componente host che il test cambia dopo il primo render è un
  `signal`**, letto nel template come `[input]="campo()"` e cambiato con `.set(…)`, e un form legato
  si riconfigura (`setValidators`, `setValue` sul controllo già legato) invece di essere sostituito.
  Un campo semplice riassegnato, o un `FormGroup` nuovo, non arriva al componente: il test passa
  senza esercitare l'input. Così sono scritti gli spec di autocomplete (`syncFormWithText`), date
  (`activeLanguageOverride`) e tabs dopo `f5f725e2`, che li ha corretti perché passavano a vuoto.
  Per la stessa ragione l'asserzione verifica l'effetto (la lingua attiva cambia, la locale è
  diversa), non `toBeDefined()`. Le correzioni di select, della lista delle opzioni e di date
  (`4b86ebe9`, `5b82dd89`, `080dd6f1`) seguono lo stesso schema: un blocco `describe` nuovo nello
  spec del componente, con un host che usa il componente come lo userebbe un'applicazione (per date
  un `FormControl` legato), e l'asserzione sull'effetto visibile: l'attributo `aria-label` tradotto,
  lo stesso nodo dopo aver ricreato le opzioni, il valore del controllo dopo il blur.
- **Ciò che jsdom non calcola si prova in un browser vero**, in `<nome>.browser.spec.ts`: lo
  eseguono solo `pnpm test:browser` e `vitest.browser.config.ts` (Chromium con Playwright, `include`
  dei soli `*.browser.spec.ts`), mentre `vite.config.ts` li esclude da `vitest run`, e quindi dal
  workflow delle PR. Lo spec avvia un host con `bootstrapApplication` e importa `zone.js`; quello di
  date importa anche il CSS di `air-datepicker`, senza il quale il calendario non ha la transizione
  di chiusura, e il modulo CSS è dichiarato in `projects/quang/components/date/air-datepicker-css.d.ts`
  perché `vite/client` non si risolve. Così sono scritti gli spec di table (filtro della riga
  selezionata, `115dba32`) e date (blur in chiusura, Esc, testo digitato, `8c1c7445`, `b0232e6c`,
  `28b40799`).
- **Un `@for` su opzioni o scelte che chi usa il componente passa da fuori traccia una chiave
  naturale** (`track val.value` in `select.component.html`), non l'oggetto: chi ricrea l'array con
  gli stessi valori fa altrimenti distruggere e ricreare ogni elemento.
- **Un testo che il template mette in un attributo ARIA passa da `transloco` come quello a video**:
  gli input di etichetta portano chiavi di traduzione, e un `[attr.aria-label]` senza pipe fa leggere
  allo screen reader la chiave grezza (vedi `option-list.component.html`).
- **Un campo di form deve funzionare anche con i signal forms** (`[formField]` di
  `@angular/forms/signals`), che danno al componente un controllo senza `valueChanges`: un componente
  che si iscrive a quello stream lo fa con la catena opzionale, come la base
  (`quang-base-component.directive.ts`), o ne controlla la presenza e fa lo stesso lavoro nella
  scrittura e nel cambiamento del valore, come autocomplete (`isSignalFormControl`). Un controllo
  proprio del componente, come l'obbligatorietà del wysiwyg, si registra come `NG_VALIDATORS`
  invece di scrivere gli errori sul controllo: così lo eseguono entrambi i tipi di form. La
  copertura sta in uno spec a parte, `<nome>.signal-forms.spec.ts`, con un host che lega il
  componente a un `form()` con `[formField]`: ci sono per input, autocomplete e wysiwyg.
- I commit di questa forma aggiungono anche una sezione in `CHANGELOG.md` con la versione, divisa
  in `Added`, `Changed`, `Fixed`, `Docs`.

## Come si verifica

- `pnpm exec vitest run` (o `pnpm exec vitest run <spec>` per un file solo; `pnpm test` resta in
  watch): Vitest sui soli spec di `projects/quang/` (`include` di `vite.config.ts`, che
  `vitest.config.ts` riesporta), snapshot compresi, esclusi i `*.browser.spec.ts`. Il playground non
  ha test.
- `pnpm test:browser` per gli spec nel browser, se il componente ne ha.
- `pnpm build:quang` per l'entry point nuovo, e `pnpm build:playground` per la showcase.
- `pnpm start:playground` e la pagina `components/<nome>` nelle due lingue: gli esempi girano, il
  codice mostrato è quello dell'esempio, il README compare.
- Il resto del playground è descritto in [Playground](../features/playground.md).
