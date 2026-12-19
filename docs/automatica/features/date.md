# Date

## Cosa fa

Un campo per scegliere una data, un orario, o un intervallo fra due date. La casella si può
compilare a mano oppure aprendo un calendario, e il valore che finisce nel form è sempre una stringa
ISO in UTC — non quello che si legge nella casella, che è formattato secondo il formato configurato.

Ha quattro modi d'uso, combinabili solo in parte: la data sola, la data con l'orario, il solo
orario, e l'intervallo. L'intervallo esclude l'orario. Il calendario può stare in una tendina che si
apre al click, oppure essere sempre visibile in linea; in quel caso la casella di testo sparisce
alla vista e all'accessibilità, e il componente diventa il solo calendario.

## Entry point

- `projects/quang/components/date/date.component.ts` — il componente `<quang-date>`, esportato
  dall'entry point secondario `quang/components/date`.
- Input di formato e lingua: `dateFormat` (default `dd/MM/yyyy`), `timeFormat` (default `HH:mm`),
  `activeLanguageOverride`.
- Input di modo: `timepicker`, `showOnlyTimepicker`, `rangeSelection`, `showInline`,
  `multipleDatesSeparator`.
- Input di limite: `minDate`, `maxDate`, `minHour`, `maxHour`, `minMinute`, `maxMinute`.
- Input di aspetto e fuga: `calendarClasses`, `buttonClass`, `datepickerOptions` — quest'ultimo dà
  accesso diretto alle opzioni della libreria del calendario.
- Proiezione di contenuto: il contenuto senza selettore diventa l'icona del bottone che apre il
  calendario; senza contenuto proiettato il bottone resta nascosto. Lo slot `[help-icon]` è per il
  tooltip del messaggio di aiuto.

## Come funziona

Il calendario non è scritto qui: è un'istanza di `air-datepicker` costruita sull'elemento della
casella. Tutta la logica del componente sta nel tenere allineate tre cose che possono divergere — il
testo nella casella, la selezione del calendario, e il valore del controllo di form.

Il montaggio del calendario sta in un solo metodo, richiamato da un `effect`: ogni volta che cambia
un input che lo riguarda, il metodo ricostruisce le opzioni e le applica. Se l'istanza esiste già la
aggiorna invece di ricrearla, e l'aggiornamento è silenzioso quando il calendario non è visibile,
così non si riapre da solo. Un'eccezione: il passaggio fra tendina e calendario in linea non è
applicabile a caldo, quindi il componente ricorda con quale dei due modi ha creato l'istanza e la
distrugge per rifarla quando quel modo cambia. Quando l'aggiornamento arriva senza una data da
selezionare, la selezione del calendario si svuota solo se ne ha una: lo svuotamento della libreria,
anche silenzioso, scrive nella casella un istante dopo, e a selezione già vuota cancellerebbe il
testo che l'utente sta digitando.

**Il valore non raggiunge il form appena si sceglie una data.** Il componente sovrascrive il metodo
che la base usa per propagare, e la sua versione normalizza il valore e lo scrive nel segnale
interno, ma non chiama la propagazione della base. Il passaggio al controllo avviene in un secondo
metodo, invocato alla chiusura del calendario, al blur e, nel modo in linea, subito dopo ogni
selezione — perché un calendario in linea non si chiude mai e altrimenti il valore non partirebbe
mai. Questo spiega perché nel modo a tendina il `formControl` si aggiorna quando il calendario si
chiude o il campo perde il fuoco, non al click sul giorno.

Il blur della casella, fuori dal modo in linea, rilegge il testo e lo propaga al controllo quando il
calendario è chiuso o il puntatore è fuori dal calendario (`onBlurHandler`), e solo dopo chiude il
calendario: la notifica di chiusura della libreria arriva a fine transizione, e un submit cliccato
nel frattempo leggerebbe il valore vecchio. Con il puntatore dentro al calendario aperto il blur non
propaga niente. Un caso a parte è il blur che arriva mentre il calendario si sta chiudendo — non più
visibile ma con il suo elemento ancora nel DOM: la libreria toglie il fuoco alla casella dentro la
propria chiusura, prima di notificare la data scelta, e il testo della casella è ancora quello
vecchio. Lì il blur propaga senza rileggere il testo, che altrimenti annullerebbe il giorno appena
scelto. Per lo stesso motivo Esc, a calendario aperto, rilegge il testo della casella prima di
chiudere: il blur che segue la chiusura non lo rilegge più. Lo stesso vale per i campi dell'orario dentro al calendario: il loro blur, con il
puntatore fuori, propaga il valore prima di chiudere.

La normalizzazione è la regola di dominio del componente: quando l'orario non è in gioco, la parte
oraria viene azzerata a `T00:00:00.000Z` prima di scrivere; quando è in gioco il solo orario, la
parte di data viene ripresa dal valore corrente, così cambiare l'ora non sposta il giorno. La
conversione a UTC non usa il fuso: sottrae lo scarto del fuso locale dal timestamp, cioè conserva il
giorno che l'utente ha visto invece dell'istante assoluto. Se il valore normalizzato coincide con
quello corrente il metodo esce senza scrivere, e questo interrompe il ciclo fra selezione e
riallineamento del calendario.

Sull'intervallo c'è un vincolo di sequenza: la libreria del calendario notifica anche le selezioni
parziali, quando l'utente ha scelto solo la data iniziale. Il componente le scarta e commette il
valore solo a intervallo completo, perché una scrittura parziale farebbe ripartire il riallineamento
del calendario e il secondo click andrebbe perso.

Il testo digitato a mano segue una strada sua: viene interpretato solo quando la sua lunghezza
combacia con quella del formato **e** corrisponde al formato. Finché non combacia, il valore del
form non cambia — non c'è uno stato «data incompleta». Alla chiusura del calendario e al blur il
componente rilegge il testo della casella con la stessa regola (`syncValueFromInputText`), e lì
accetta anche l'anno a due cifre, provando il formato con `yyyy` sostituito da `yy`; un campo vuoto,
un testo che non corrisponde a niente o una data che il formato accetta ma che non si interpreta
(un anno a tre cifre) danno `null`. Nell'intervallo il testo viene spezzato sul separatore
configurato e le due metà sono valutate una per una, ciascuna con la possibilità di risultare nulla.

La posizione della tendina è decisa prima di aprirla, confrontando lo spazio sotto la casella con
un'altezza fissa del calendario: se non ci sta, la tendina va sopra. Il calcolo viene rifatto allo
scorrimento della pagina, con un ritardo, ma solo se il calendario è visibile.

La lingua del calendario è la prima disponibile fra: l'input di forzatura, la lingua attiva del
servizio di traduzione se quel servizio è presente, la lingua del browser. Le lingue caricate sono
tre — inglese, italiano, francese — e qualunque altra ricade sull'inglese (`getLocale`). Due
conseguenze della scelta. Con il servizio di traduzione presente la lingua del browser non viene mai
consultata: finché il servizio non ha una lingua attiva vale l'inglese. Il confronto è sulla stringa
intera, senza maiuscole: una lingua con la regione, come la `it-IT` che i browser riportano di
solito, non è `it` e ricade sull'inglese.

Il campo orario dentro al calendario viene ritoccato a mano dopo che la libreria lo ha reso: gli
input diventano di tipo numerico con due cifre e la classe del framework di stile. Poiché la
libreria può ridisegnarli, l'ascolto delle modifiche non è sui singoli input ma sulla radice del
calendario, in cattura, e viene registrato una volta sola marcando la radice con un attributo dato.

Il fuoco e la chiusura hanno diverse protezioni, tutte contro lo stesso rischio: il blur della
casella non deve chiudere il calendario mentre il mouse è dentro al calendario, e il ritorno del
fuoco alla casella dopo la chiusura avviene solo se l'utente aveva davvero interagito — altrimenti
due datepicker vicini si rimbalzano il fuoco in un ciclo mentre si naviga con Tab. Da tastiera,
Invio e Freccia giù aprono il calendario, Esc lo chiude (dopo aver riletto il testo, come sopra).

Lo stato disabilitato non si limita alla casella: il componente ripassa gli input dentro al
calendario e li disabilita uno per uno, aggiungendo una classe alla radice.

Il registro delle osservazioni annota due punti di questo file: il callback `onShow` fornito
dall'esterno, e la lingua del browser con la regione che ricade sull'inglese
(`docs/automatica/osservazioni.md`).

## Dipende da

- `Base dei componenti` (`projects/quang/components/shared/`) — la classe base del controllo di form,
  da cui arrivano valore, validazione, id, etichetta ed errori. Vedi
  `docs/automatica/condivisi/base-componenti.md`.
- `Traduzioni` (`projects/quang/translation/`) — iniettato in modo opzionale, serve solo a decidere
  la lingua del calendario. Vedi `docs/automatica/features/traduzioni.md`.
- `Tooltip` (`projects/quang/overlay/tooltip/`) — usato solo per il messaggio di aiuto. Vedi
  `docs/automatica/features/tooltip.md`.

Confini esterni: `air-datepicker` fornisce il calendario e il selettore di orario, `date-fns`
formatta e interpreta le stringhe, `@jsverse/transloco` traduce etichetta, segnaposto e messaggi.
