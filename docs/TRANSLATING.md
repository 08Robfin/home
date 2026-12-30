# Bidra med oversettelser til Home

## Uten kode

1. Åpne **Home-sprak.html** i en nettleser. Velg språket du vil forbedre.
2. Søk etter teksten du ser i appen. Sammenlign med den engelske teksten og rett forslaget i skrivefeltet.
3. Velg **Endret** for å lese gjennom arbeidet. Velg **Må rettes** hvis nedlastingsknappen er grå.
4. Trykk **Last ned språkfil** før du lukker fanen. Last ned én fil per språk. Siden sender ingenting automatisk.
5. Send JSON-filen til den som vedlikeholder Home, eller foreslå endringene i den tilsvarende språkfilen i en pull request. Nevn gjerne hvor i appen teksten vises. Unngå ekte navn, adresser og betalingsopplysninger.

## Hvis du redigerer JSON direkte

Bruk UTF-8. Bokmål ligger i `frontend/locales/nb.json`, nynorsk i `frontend/locales/nn.json`, engelsk i `frontend/locales/en.json` og nordsamisk i `frontend/locales/se.json`. Engelsk er referansespråket. Endre verdien til høyre og la nøkkelen til venstre stå.

```json
{
  "pay.owe": "Du skuldar {{name}}",
  "expenses.count_one": "{{count}} utgift",
  "expenses.count_other": "{{count}} utgifter"
}
```

- Flytt gjerne variablene i setningen. Behold navnene og begge klammeparentesene. `{{arg0}}` er den første verdien i et varsel.
- Bruk hele setninger der ordrekkefølgen varierer. Velg korte uttrykk for knapper og skriv direkte til leseren.
- Behold `\n` i e-post og `{{link}}` i lenker. Bruk ren tekst og typografiske anførselstegn som « ».
- Nordsamisk har også `_two`. Bruk formen for to når setningen krever det. Les mer om [flertallsformer](https://www.i18next.com/translation-function/plurals) og [variabler](https://www.i18next.com/translation-function/interpolation) hos i18next.

Kjør `node scripts/check-translations.mjs` i den utpakkede mappen med Node.js 24. Du trenger ingen andre pakker. Sjekken finner manglende og uventede nøkler, tomme felt, feil variabler og manglende flertallsformer. Be en språkkyndig lese gjennom ordvalg og grammatikk.

## Legge til et språk

Kopier den engelske filen og bruk språkkoden i filnavnet. Kjør sjekken for å finne nødvendige flertallsformer. Send filen til vedlikeholderen. Før språket blir tilgjengelig i appen, må vedlikeholderen registrere språknavnet, velge dato- og tallformat, oppdatere listen over filer for frakoblet bruk og teste på mobil.
