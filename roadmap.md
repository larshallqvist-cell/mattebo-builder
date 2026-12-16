# Roadmap

## Fem snabba
- [x] Färdiga kapitel 3-paket för Åk 6–9, fem grundläggande frågor per delkapitel.
- [x] Lärarens förhandsgranskning, start/stäng och elevsvar med manuella kommentarer.
- [x] Elevens fem frågor med flerval, inskrivning, matchning och egen förklaring.
- [x] Säker serverrättning, egen svarshistorik och resultat i Elevkortet.
- [x] Testa riktig lärar-/elevomgång och behörigheter (elev svarar, lärare kommenterar och stänger, facit efter stängning).
- [ ] Mobilvy för elevens fem frågor och lärarvyn.

## Valda säkerhetsfynd
- [x] Stoppa läsning av de sju valda resultattabellerna efter indraget godkännande.
- [x] Kontrollera spelmatrisen på servern för Kistan, Enheter och Sannolikhet.
- [x] Stoppa anonym rollkontroll och elevstyrd automatisk klasstilldelning.
- [x] Sänka skepps kompiskod: fyrsiffrigt format behålls enligt lärarens beslut.
- [x] Testa ändringarna och uppdatera endast de valda fyndens status (12 åtgärdade; kompiskoden kvar).

## Senare
- [ ] Läraren granskar självskattningsfrågorna (väntar på läraren).

## Studio: glasspinneburken
- [x] Tydlig Glasspinne-snurr-knapp på varje bild i Studio och äldre HTML-genomgångar; provkörd på 50 Studiobilder och äldre bildbyte.
- [x] Centrerad burk ovanför tavelgränsen, E/snabbare snurr, frånvaro/grupp och döljning.
- [x] Verifiera placering, drag och presentationskontroller på dator och iPad-storlek (även 15 % och helskärm).

## ChatGPT: interna spelresultat
- [x] Säker lärarinloggning och samtycke för extern ChatGPT-koppling (samtyckesbeslut testade med simulerad klient).
- [x] Skrivskyddade verktyg för elevnamn och spelresultat utan elev-e-postadresser.
- [x] Kontrollera behörigheter, alla 13 spelens resultatläsning, samtyckessida och integrationskatalog; 16 tester passerar.
- [ ] Publicering och anslutning i användarens ChatGPT (väntar på användaren).

## Exportera elevresultat för analys
- [x] Excel-export i lärarpanelen med flikar, årskurs- och datumval, skrivskyddad.
- [x] Elevnamn och årskurs i filen (lärarens önskemål), valbart att stänga av namn.
- [x] Testa nedladdningen som inloggad lärare och kontrollera filens innehåll (alla årskurser, Åk 6 med datumintervall, utan namn).

## Sökmotorgranskning
- [x] Egna sidtitlar/beskrivningar per sida, delningsbild, sitemap, Om-avsnitt och tydliga årskurslänkar.
- [x] Google Search Console: mattebo.com verifierad och sitemap inskickad.

## Uppgiftsfabriken
- [x] Etapp 1: kontrollpanel, uppgiftsmotor (bråk, procent, algebra, taluppfattning), A4-förhandsvisning, utskrift, facit, mallar, tester.
- [ ] Läraren granskar uppgiftstyperna och nivåerna (väntar på läraren).
- [ ] Kapitel och lärobok styr urvalet av delmoment (väntar på lärarens kapitelindelning per bok).
- [x] Elevläge: knappen Uppgifter på klassidorna, eleven väljer område/delmoment/nivå, rundor om 10, direkt rättning, inget sparas.
- [ ] Senare etapper: sparade elevresultat per moment, klasstilldelning, individuell repetition (väntar på beslut om datamodell).

## Matematiklaboratoriet
- [x] Det hemliga talet: levererad kod inlagd, rum via säker serverfunktion, länk i lärarpanelen och ny kategori på klassidorna.
- [x] Fleranvändarprov med lärare och två tillfälliga elevkonton (server 23 kontroller, webbläsare 12 kontroller).
- [ ] Publicering (väntar på Lasses godkännande).

## Julgranen som startknapp
- [x] Pyttepytteliten julgran i headern på åk 6–9 som startknapp till Det hemliga talet.
- [x] Provkör granen i webbläsaren som inloggad lärare: syns i headern, pyttepytteliten, klicket öppnar aktiviteten, syns på mobilbredd.
- [x] Granen står bara fram 1 dec – 13 jan;regeln ligger i src/lib/julgran.ts och testas i tests/julgran.test.ts.
