/** Self-assessment after each sub-chapter: scale, default questions and summaries. */

/** Three levels, 1–3. Older answers saved on the earlier 0–4 scale are ignored. */
export const SCALE: { value: number; label: string }[] = [
  { value: 1, label: "Nja, kanske med lite hjälp" },
  { value: 2, label: "Ja, jag är ganska säker" },
  { value: 3, label: "Jag känner mig helt säker" },
];

export const isScaleValue = (v: unknown): v is number => SCALE.some((s) => s.value === v);

export const INSTRUCTION =
  "Svara ärligt – dina svar hjälper oss att se vad du behöver öva på.";

type Bank = Record<string, string[][]>; // "grade-chapter" -> per section index

export const DEFAULT_QUESTIONS: Bank = {
  "6-1": [
    ["Jag kan ge exempel på naturliga tal.", "Jag kan visa ett negativt tal på en tallinje.", "Jag kan säga vad varje siffra är värd i ett decimaltal, till exempel 3,25.", "Jag kan placera decimaltal på en tallinje."],
    ["Jag kan räkna addition med decimaltal, till exempel 2,5 + 1,35.", "Jag kan räkna subtraktion med decimaltal, till exempel 5 − 2,35.", "Jag kan skriva 5 som 5,00 och visa att det är samma värde.", "Jag kan räkna ungefär för att kontrollera om mitt svar verkar stämma."],
    ["Jag kan multiplicera ett decimaltal med ett heltal, till exempel 3 · 1,4.", "Jag kan dividera ett decimaltal med ett heltal, till exempel 8,4 ÷ 2.", "Jag kan kontrollera att decimaltecknet hamnat rätt i mitt svar.", "Jag kan förklara varför 8,4 ÷ 2 blir mindre än 8,4."],
    ["Jag kan multiplicera två decimaltal, till exempel 0,2 · 0,3.", "Jag kan förklara hur jag hittar decimaltecknets plats när jag multiplicerar två decimaltal.", "Jag kan multiplicera ett tal med 10, 100 och 1 000.", "Jag kan förklara varför 8 · 0,5 är hälften av 8."],
    ["Jag kan dividera ett tal med 10, 100 och 1 000.", "Jag kan fortsätta en division när svaret behöver decimaler, till exempel 7 ÷ 2.", "Jag kan göra om 4 ÷ 0,5 till 40 ÷ 5 och förklara varför svaret blir samma.", "Jag kan förklara varför 4 ÷ 0,5 blir större än 4."],
    ["Jag kan läsa tal i miljoner och miljarder.", "Jag kan skriva tal i miljoner och miljarder.", "Jag kan förklara vad 10³ och 10⁶ betyder.", "Jag kan avrunda stora tal, till exempel till närmaste tiotusental eller miljon.", "Jag kan räkna ungefär med stora tal för att kontrollera ett svar."],
    ["Jag kan visa att binära tal skrivs med bara 0 och 1.", "Jag kan säga vad platserna i ett binärt tal är värda: 1, 2, 4, 8 och så vidare.", "Jag kan göra om ett binärt tal, till exempel 1011, till ett tal i vårt vanliga talsystem.", "Jag kan skriva ett tal i vårt vanliga talsystem, till exempel 6, som ett binärt tal."],
  ],
  "6-2": [
    ["Jag kan visa vilken del av ett bråk som är täljare och vilken som är nämnare.", "Jag kan förklara vad täljaren och nämnaren berättar, till exempel i 2/5.", "Jag kan addera bråk med samma nämnare, till exempel 2/5 + 1/5.", "Jag kan subtrahera bråk med samma nämnare, till exempel 4/5 − 1/5.", "Jag kan visa med en bild varför 4/4 är en hel."],
    ["Jag kan visa med en bild vad 1 ½ betyder.", "Jag kan skriva 5/2 i blandad form.", "Jag kan avgöra om ett bråk är mindre än, lika med eller större än 1.", "Jag kan skriva 2 ½ som ett bråk."],
    ["Jag kan skriva 1/2, 1/4 och 1/10 som decimaltal.", "Jag kan göra om ett bråk till ett decimaltal genom division.", "Jag kan avgöra vilket som är störst: ett bråk eller ett decimaltal, till exempel 1/2 eller 0,6.", "Jag kan placera bråk och decimaltal på samma tallinje."],
    ["Jag kan räkna ut 1/3 av 18.", "Jag kan räkna ut 2/3 av 18.", "Jag kan visa med en bild hur jag hittar 2/3 av ett antal.", "Jag kan lösa en textuppgift där jag ska räkna ut en del av ett antal."],
    ["Jag kan förklara att procent betyder hundradelar.", "Jag kan visa vad 50 % och 100 % betyder i en bild.", "Jag kan skriva 25 % som bråk och decimaltal.", "Jag kan uppskatta ungefär hur många procent av en figur som är färgad."],
    ["Jag kan ge exempel på något som är omöjligt, något som kan hända och något som är säkert.", "Jag kan skriva chansen att slå en sexa med en vanlig tärning som ett bråk.", "Jag kan visa var en sannolikhet hör hemma mellan 0 och 1.", "Jag kan jämföra två händelser och säga vilken som har störst chans att hända."],
    ["Jag kan räkna ut 10 % av ett tal utan miniräknare.", "Jag kan räkna ut 1 % av ett tal utan miniräknare.", "Jag kan använda 10 % för att räkna ut 20 % och 5 % av ett tal.", "Jag kan räkna ut hur många kronor priset sänks, till exempel vid 20 % rabatt på 200 kr."],
  ],
  "6-3": [
    ["Jag kan förklara vad det betyder att två saker är proportionella, till exempel att dubbelt så många äpplen kostar dubbelt så mycket.", "Jag kan använda kilopris eller styckpris för att räkna ut vad flera varor kostar.", "Jag kan fylla i en tabell som visar ett proportionellt samband, till exempel tid och sträcka.", "Jag kan avgöra om en graf visar proportionalitet (att linjen är rak och börjar i nollpunkten origo)."],
    ["Jag kan använda ett träddiagram för att visa alla möjliga kombinationer.", "Jag kan räkna ut antalet kombinationer med multiplikation, till exempel 3 tröjor och 4 byxor (3 · 4 = 12).", "Jag kan systematiskt lista alla möjliga utfall i en enkel situation så att ingen glöms bort.", "Jag kan skilja på situationer där ordningen spelar roll och där den inte gör det."],
    ["Jag kan räkna ut ett uttryck i rätt ordning (multiplikation och division före addition och subtraktion).", "Jag kan räkna ut ett uttryck med parenteser, till exempel (4 + 6) · 3.", "Jag kan skriva ett numeriskt uttryck som passar till en enkel textuppgift.", "Jag kan förklara skillnaden mellan 3 + 2 · 4 och (3 + 2) · 4."],
    ["Jag kan förklara vad en variabel är, till exempel att bokstaven x står för ett tal vi inte vet än.", "Jag kan skriva ett uttryck för en situation, till exempel ”3 kr mer än x” som x + 3.", "Jag kan räkna ut värdet av ett uttryck om jag vet vad x är, till exempel x + 7 när x = 5.", "Jag kan förklara vad 2x betyder (att det är 2 gånger x)."],
    ["Jag kan förenkla enkla uttryck genom att lägga ihop lika termer, till exempel 2x + 3x = 5x.", "Jag kan förenkla uttryck med både variabler och vanliga tal, till exempel 3x + 4 + 2x + 1.", "Jag kan beräkna värdet av ett uttryck med flera räknesätt, till exempel 4x − 3 när x = 5.", "Jag kan förklara varför man inte kan förenkla 3x + 2 till 5x."],
    ["Jag kan se regeln i en talföljd och skriva nästa tal, till exempel 3, 7, 11, 15...", "Jag kan rita eller beskriva nästa figur i ett figurmönster.", "Jag kan förklara med ord hur ett mönster förändras för varje steg.", "Jag kan skriva en enkel formel eller ett uttryck med n som beskriver mönstret."],
    ["Jag kan förklara vad likhetstecknet betyder i en ekvation (att det är lika mycket på båda sidor).", "Jag kan lista ut vad x är i en enkel ekvation, till exempel x + 8 = 15.", "Jag kan lösa en ekvation med multiplikation, till exempel 4x = 24.", "Jag kan pröva om mitt svar stämmer genom att sätta in talet i ekvationen och se om båda leden blir lika."],
  ],
  "6-4": [
    ["Jag kan känna igen och namnge vanliga tvådimensionella figurer: triangel, kvadrat, rektangel, parallellogram och cirkel.", "Jag kan skilja på sträcka, linje och stråle.", "Jag kan känna igen och namnge vanliga tredimensionella kroppar: rätblock, kub, prisma, pyramid, cylinder, kon och klot.", "Jag kan förklara vad ett hörn, en kant och en sidoyta är på en geometrisk kropp."],
    ["Jag kan känna igen och namnge spetsiga, räta och trubbiga vinklar.", "Jag vet att ett helt varv är 360° och att en rät vinkel är 90°.", "Jag kan mäta en vinkel med en gradskiva.", "Jag kan rita en vinkel med ett bestämt gradtal, till exempel 45° eller 120°."],
    ["Jag kan rita eller hitta en speglingslinje (symmetrilinje) i en figur.", "Jag kan avgöra om en figur har spegelsymmetri eller inte.", "Jag kan spegla en enkel figur i en speglingslinje i ett rutnät.", "Jag kan ge exempel på symmetri i naturen eller i bokstäver och symboler."],
    ["Jag kan omvandla mellan längdenheter: km, m, dm, cm och mm.", "Jag vet vad skala 1:2 (förminskning) och skala 2:1 (förstoring) betyder.", "Jag kan räkna ut verklig längd om jag vet längden på en bild eller karta i skala 1:100.", "Jag kan avgöra om en viss skala innebär en förminskning eller en förstoring."],
    ["Jag kan förklara vad omkrets är med egna ord.", "Jag kan räkna ut omkretsen av en månghörning genom att addera alla sidors längder.", "Jag kan räkna ut omkretsen av en rektangel när jag vet längden och bredden.", "Jag kan uppskatta omkretsen av ett föremål i klassrummet och välja en lämplig enhet."],
    ["Jag kan förklara skillnaden mellan längd, area och volym.", "Jag kan räkna ut arean av en rektangel med formeln basen · höjden.", "Jag kan räkna ut arean av en rätvinklig triangel genom att ta hälften av en rektangel.", "Jag kan räkna ut volymen av ett rätblock genom att multiplicera längd, bredd och höjd."],
  ],
  "7-1": [
    ["Jag kan ge exempel på naturliga tal.", "Jag kan säga vad varje siffra är värd i ett stort tal, till exempel 40 503.", "Jag kan jämföra och ordna naturliga tal efter storlek.", "Jag kan avgöra om ett tal är delbart med 2, 3, 5 eller 10."],
    ["Jag kan räkna ut 3 + 4 · 2 i rätt ordning.", "Jag kan räkna ut ett uttryck med parenteser, till exempel (3 + 4) · 2.", "Jag kan räkna ut ett uttryck med division, till exempel 20 − 12 ÷ 4.", "Jag kan skriva ett uttryck som passar en enkel textuppgift."],
    ["Jag kan visa negativa tal på en tallinje.", "Jag kan avgöra vilket tal som är störst, till exempel −3 eller −7.", "Jag kan räkna addition och subtraktion med negativa tal, till exempel −2 + 5 och 3 − 8.", "Jag kan använda negativa tal i en vardaglig situation, till exempel temperatur."],
    ["Jag kan ge exempel på tal som kan skrivas som bråk.", "Jag kan placera bråk och decimaltal på en tallinje.", "Jag kan skriva ett bråk som decimaltal, till exempel 3/4.", "Jag kan jämföra två bråk, till exempel 2/3 och 3/5."],
    ["Jag kan förlänga och förkorta ett bråk.", "Jag kan addera bråk med olika nämnare, till exempel 1/2 + 1/3.", "Jag kan subtrahera bråk med olika nämnare, till exempel 3/4 − 1/6.", "Jag kan räkna ut en del av ett antal, till exempel 3/5 av 40."],
    ["Jag kan multiplicera två decimaltal, till exempel 1,2 · 0,3.", "Jag kan dividera ett decimaltal med ett heltal, till exempel 7,5 ÷ 3.", "Jag kan kontrollera att decimaltecknet hamnat rätt i mitt svar.", "Jag kan välja räknesätt i en textuppgift och förklara mitt val."],
    ["Jag kan dividera med 10, 100 och 1 000.", "Jag kan dividera med ett decimaltal, till exempel 6 ÷ 0,2.", "Jag kan förklara varför 6 ÷ 0,2 blir större än 6.", "Jag kan förklara varför 6 ÷ 200 blir mindre än 1."],
    ["Jag kan avrunda ett tal till heltal och till en decimal.", "Jag kan avrunda till närmaste tiotal, hundratal och tusental.", "Jag kan göra ett överslag, till exempel 48 · 21 ≈ 50 · 20.", "Jag kan använda ett överslag för att kontrollera om mitt svar verkar stämma."],
  ],
  "7-2": [
    ["Jag kan förklara vad en variabel är, till exempel x.", "Jag kan skriva ett uttryck för en situation, till exempel ”x kronor plus 5 kronor”.", "Jag kan räkna ut värdet av 3x + 2 när x = 4.", "Jag kan förklara vad uttrycket 2x betyder."],
    ["Jag kan fortsätta ett talmönster eller figurmönster.", "Jag kan beskriva med ord hur ett mönster växer.", "Jag kan skriva ett uttryck för figur nummer n i ett enkelt mönster.", "Jag kan använda mitt uttryck för att räkna ut en figur långt fram, till exempel figur 50."],
    ["Jag kan förenkla ett uttryck som 3x + 2x.", "Jag kan förenkla ett uttryck med både x-termer och tal, till exempel 4x + 3 − x + 5.", "Jag kan ta bort en parentes, till exempel 2(x + 3).", "Jag kan kontrollera en förenkling genom att sätta in ett tal för x."],
    ["Jag kan förklara vad likhetstecknet betyder i en ekvation.", "Jag kan lösa en ekvation som x + 7 = 12.", "Jag kan lösa en ekvation som 3x − 4 = 11.", "Jag kan pröva om mitt svar stämmer genom att sätta in det i ekvationen."],
    ["Jag kan välja vad x ska betyda i en textuppgift.", "Jag kan skriva en ekvation som passar en enkel textuppgift.", "Jag kan lösa ekvationen och svara på frågan i uppgiften.", "Jag kan avgöra om mitt svar är rimligt i situationen."],
    ["Jag kan lösa en ekvation som 5x + 2 = 3x + 10.", "Jag kan förklara varför jag gör samma sak i båda leden.", "Jag kan samla x-termerna i ett led och talen i det andra.", "Jag kan pröva mitt svar i båda leden."],
  ],
  "7-3": [
    ["Jag kan förklara vad prefixen kilo-, deci-, centi- och milli- betyder, till exempel att centi är en hundradel.", "Jag kan omvandla mellan längdenheterna km, m, dm, cm och mm, till exempel 2,5 m till 250 cm.", "Jag kan omvandla mellan massenheterna kg, hg och g och mellan rymdenheterna L, dl, cl och ml.", "Jag kan välja en lämplig enhet när jag mäter, till exempel mm för ett mynts tjocklek och km för avståndet mellan städer."],
    ["Jag kan förklara vad en skala betyder, till exempel att 1:100 innebär att 1 cm på bilden är 100 cm i verkligheten.", "Jag kan räkna ut verklig längd när jag vet längden på en karta eller ritning i skala.", "Jag kan avgöra om en skala gör något större eller mindre, till exempel 2:1 jämfört med 1:2.", "Jag kan rita en enkel ritning av ett rum i en vald skala."],
    ["Jag kan känna igen spetsiga, räta och trubbiga vinklar och säga hur stora de är.", "Jag kan mäta en vinkel med gradskiva och avläsa antalet grader rätt.", "Jag kan rita en vinkel med ett bestämt gradtal, till exempel 65°.", "Jag kan förklara vad en sidovinkel är och att två sidovinklar tillsammans är 180°."],
    ["Jag kan förklara att vinkelsumman i en triangel är 180°.", "Jag kan räkna ut den tredje vinkeln i en triangel när jag vet de andra två.", "Jag kan dela en fyrhörning i två trianglar för att förstå att vinkelsumman är 360°.", "Jag kan räkna ut vinkelsumman i en månghörning genom att dela upp den i trianglar."],
    ["Jag kan förklara vad omkrets är med egna ord.", "Jag kan räkna ut omkretsen av en rektangel och av en triangel.", "Jag kan räkna ut omkretsen av en cirkel när jag vet diametern, med π ≈ 3,14.", "Jag kan räkna baklänges och hitta diametern när jag vet cirkelns omkrets."],
    ["Jag kan räkna ut arean av en rektangel och ange svaret i rätt enhet, till exempel cm².", "Jag kan förklara varför en triangels area är hälften av en rektangels.", "Jag kan omvandla en parallellogram till en rektangel för att räkna ut dess area.", "Jag kan dela en sammansatt figur i rektanglar och trianglar för att räkna ut arean."],
  ],
  "7-4": [
    ["Jag kan förklara vad det betyder att två storheter är proportionella, till exempel att dubbelt så många glassar kostar dubbelt så mycket.", "Jag kan använda ett enhetspris för att räkna ut vad ett annat antal kostar.", "Jag kan fylla i en tabell som visar ett proportionellt samband.", "Jag kan avgöra om ett samband är proportionellt utifrån en graf, att linjen är rak och går genom origo."],
    ["Jag kan omvandla mellan sekunder, minuter och timmar, till exempel 90 minuter till 1,5 timme.", "Jag kan räkna ut hur lång tid något pågår mellan två klockslag.", "Jag kan läsa en tidtabell och räkna ut hur lång en restid är.", "Jag kan välja en lämplig tidsenhet, till exempel sekunder för ett lopp och timmar för en tågresa."],
    ["Jag kan använda sambandet sträcka = hastighet · tid för att räkna ut en av storheterna.", "Jag kan räkna ut hastigheten när jag vet sträckan och tiden, till exempel 150 km på 3 h.", "Jag kan räkna ut sträckan eller tiden när jag vet hastigheten.", "Jag kan jämföra två hastigheter och förklara vilket alternativ som är snabbast."],
    ["Jag kan skriva en andel som bråk, till exempel att 3 av 5 elever är vänsterhänta betyder 3/5.", "Jag kan förenkla en andel, till exempel att 20 av 50 är 2/5.", "Jag kan jämföra två andelar som bråk och säga vilken som är störst.", "Jag kan avgöra om en andel är större eller mindre än hälften."],
    ["Jag kan förklara att procent betyder hundradelar och att 100 % är hela mängden.", "Jag kan skriva en andel som bråk, decimaltal och procent, till exempel 1/2 = 0,5 = 50 %.", "Jag kan läsa av hur stor del av en figur som är färgad och skriva det i procent.", "Jag kan räkna ut hur många procent en del är av hela, till exempel 6 av 20."],
    ["Jag kan räkna ut hur många procent en förändring är, till exempel att ett pris går från 200 kr till 250 kr.", "Jag kan skilja på procent och procentenheter, till exempel att 50 % till 60 % är 10 procentenheter.", "Jag kan jämföra två andelar med procent, till exempel vilken klass som har högst andel godkända.", "Jag kan avgöra om ett påstående i procent är rimligt, till exempel att 120 % av eleverna är frånvarande."],
    ["Jag kan räkna ut delen när jag vet andelen i procent, till exempel 20 % av 80.", "Jag kan använda 10 % och 1 % som hjälp för att räkna ut andra procentsatser.", "Jag kan räkna ut ett pris efter rabatt, till exempel 25 % rabatt på 400 kr.", "Jag kan kontrollera ett procentberäkning med ett överslag."],
  ],
  "7-5": [
    ["Jag kan förklara skillnaden mellan en omöjlig, en möjlig och en säker händelse.", "Jag kan skriva en sannolikhet som bråk, decimaltal eller procent, till exempel chansen att slå en fyra på en tärning är 1/6.", "Jag kan förklara att en sannolikhet alltid ligger mellan 0 och 1.", "Jag kan jämföra sannolikheter och säga vilket utfall som är mest sannolikt."],
    ["Jag kan läsa av värden i en tabell, ett stapeldiagram och ett linjediagram.", "Jag kan samla data i en frekvenstabell, till exempel antal röster för varje favoritdjur.", "Jag kan välja en lämplig diagramtyp för mina data och motivera valet.", "Jag kan dra en slutsats från ett diagram och förklara vad den bygger på."],
    ["Jag kan förklara vad relativ frekvens är, till exempel att 6 av 20 kast är 30 %.", "Jag kan räkna ut en relativ frekvens och skriva den som bråk eller procent.", "Jag kan förklara varför den relativa frekvensen närmar sig sannolikheten när jag gör fler försök.", "Jag kan jämföra en relativ frekvens med den teoretiska sannolikheten."],
    ["Jag kan räkna ut medelvärdet av några tal, till exempel längder eller poäng.", "Jag kan hitta medianen i en sorterad värdelista.", "Jag kan bestämma typvärdet, alltså det värde som förekommer oftast.", "Jag kan beskriva hur stor variationen är, skillnaden mellan största och minsta värde."],
    ["Jag kan räkna ut medelvärde ur en frekvenstabell, till exempel antal mål per match.", "Jag kan hitta median och typvärde i en frekvenstabell.", "Jag kan läsa av medelvärde och variation i ett diagram.", "Jag kan jämföra två klassers resultat med hjälp av medelvärde och variation."],
    ["Jag kan förklara att en hel cirkel representerar hela mängden, 100 %.", "Jag kan läsa av vilken del av ett cirkeldiagram som är störst och vilken som är minst.", "Jag kan skriva en del av ett cirkeldiagram som bråk och procent.", "Jag kan räkna ut hur många grader en sektor ska ha, till exempel att 25 % motsvarar 90°."],
  ],
  "8-1": [
    ["Jag kan förlänga och förkorta bråk.", "Jag kan skriva ett bråk i blandad form och tvärtom.", "Jag kan jämföra bråk och placera dem på en tallinje.", "Jag kan räkna ut en del av ett antal, till exempel 3/8 av 64."],
    ["Jag kan hitta en gemensam nämnare för två bråk.", "Jag kan addera bråk med olika nämnare, till exempel 2/3 + 1/4.", "Jag kan subtrahera bråk i blandad form, till exempel 2 1/2 − 3/4.", "Jag kan förklara med en bild varför 1/2 + 1/3 inte är 2/5."],
    ["Jag kan multiplicera ett bråk med ett heltal, till exempel 4 · 2/3.", "Jag kan multiplicera två bråk, till exempel 2/3 · 3/5.", "Jag kan förkorta innan jag multiplicerar.", "Jag kan förklara varför 1/2 · 1/3 blir mindre än båda bråken."],
    ["Jag kan dividera ett bråk med ett heltal, till exempel 3/4 ÷ 3.", "Jag kan dividera ett heltal med ett bråk, till exempel 3 ÷ 1/4.", "Jag kan dividera två bråk, till exempel 2/3 ÷ 4/9.", "Jag kan förklara varför 3 ÷ 1/4 blir större än 3."],
    ["Jag kan förklara vad 2⁵ betyder.", "Jag kan räkna ut en potens, till exempel 3⁴.", "Jag kan räkna i rätt ordning när ett uttryck har en potens, till exempel 2 + 3².", "Jag kan förklara skillnaden mellan (−2)² och −2²."],
    ["Jag kan skriva 10 000 som en tiopotens.", "Jag kan multiplicera och dividera med tiopotenser.", "Jag kan skriva ett stort tal i grundpotensform, till exempel 3 400 000.", "Jag kan läsa av och jämföra tal skrivna i grundpotensform."],
  ],
  "8-2": [
    ["Jag kan räkna ut hur stor andel 15 är av 60, i procent.", "Jag kan skriva en andel som bråk, decimaltal och procent.", "Jag kan räkna ut andelen med miniräknare och avrunda svaret rimligt.", "Jag kan förklara vad det hela och delen är i en uppgift."],
    ["Jag kan räkna ut hur många procent ett pris har ökat eller minskat.", "Jag kan skilja på procent och procentenheter.", "Jag kan jämföra två erbjudanden med hjälp av procent.", "Jag kan förklara varför en ökning med 10 % och sedan en minskning med 10 % inte ger samma pris."],
    ["Jag kan räkna ut det hela när jag vet delen och andelen, till exempel 20 % är 30 kr.", "Jag kan använda 1 % eller 10 % som hjälp för att hitta det hela.", "Jag kan räkna ut det ursprungliga priset efter en rabatt.", "Jag kan kontrollera mitt svar genom att räkna tillbaka."],
    ["Jag kan räkna ut delen, till exempel 35 % av 480.", "Jag kan räkna ut ett nytt pris efter en höjning eller sänkning.", "Jag kan använda förändringsfaktor, till exempel 0,8 vid 20 % rabatt.", "Jag kan göra ett överslag för att se om mitt svar är rimligt."],
    ["Jag kan förklara vad ränta är.", "Jag kan räkna ut räntan på ett belopp under ett år.", "Jag kan räkna ut hur mycket pengar det blir efter flera år med ränta på ränta.", "Jag kan jämföra två lån eller sparformer med olika ränta."],
  ],
  "8-3": [
    ["Jag kan räkna ut omkretsen och arean av en triangel, en parallellogram och en cirkel.", "Jag kan förklara skillnaden mellan omkrets och area och varför de anges i olika enheter.", "Jag kan dela en sammansatt figur i enkla figurer för att räkna ut dess area.", "Jag kan räkna baklänges och hitta en sida när jag vet arean eller omkretsen."],
    ["Jag kan räkna ut en cirkels area med formeln A = πr².", "Jag kan förklara varför arean ökar mycket när radien dubblas.", "Jag kan räkna ut arean av en cirkelsektor när jag vet vinkeln.", "Jag kan jämföra arean av två cirklar med olika radie."],
    ["Jag kan förklara vad volym och begränsningsarea är och vilka enheter de anges i.", "Jag kan räkna ut volymen och begränsningsarean av en kub och ett rätblock.", "Jag kan välja rätt enhet, till exempel cm³ för volym och cm² för begränsningsarea.", "Jag kan förklara varför rätblock med samma volym kan ha olika begränsningsarea."],
    ["Jag kan omvandla mellan volymenheterna mm³, cm³, dm³ och m³.", "Jag kan förklara varför 1 dm³ är samma sak som 1 liter och 1 cm³ är samma sak som 1 ml.", "Jag kan omvandla mellan m³ och liter, till exempel att 1 m³ rymmer 1 000 liter.", "Jag kan uppskatta en volym i vardagen, till exempel hur mycket vatten som ryms i ett badkar."],
    ["Jag kan känna igen ett prisma och en pyramid och namnge bas och höjd.", "Jag kan räkna ut volymen av ett prisma med basarean gånger höjden.", "Jag kan förklara varför en pyramids volym är en tredjedel av ett prismas med samma bas och höjd.", "Jag kan räkna ut volymen av en pyramid med kvadratisk bas."],
    ["Jag kan räkna ut volymen av en cylinder med basarean gånger höjden.", "Jag kan förklara varför en kon har en tredjedel av en cylinders volym med samma bas och höjd.", "Jag kan räkna ut volymen av ett klot när jag vet radien.", "Jag kan jämföra rymden hos en cylinder, en kon och ett klot när jag vet måtten."],
  ],
  "8-4": [
    ["Jag kan skriva ett vardagligt samband som ett algebraiskt uttryck, till exempel »två år äldre« som x + 2.", "Jag kan sätta in ett värde på x och räkna ut värdet av ett uttryck.", "Jag kan förenkla ett uttryck genom att slå ihop lika termer, till exempel 3x + 2x − x.", "Jag kan förklara vad en koefficient och en konstant är i uttrycket 5x + 3."],
    ["Jag kan beskriva ett talmönster med ord och med ett algebraiskt uttryck.", "Jag kan bestämma nästa termer i en talföljd och förklara regeln.", "Jag kan hitta en formel för den n:te termen i en talföljd, till exempel 2n + 1.", "Jag kan pröva en formel med flera värden för att se om den stämmer med mönstret."],
    ["Jag kan lösa upp en parentes som föregås av ett plus- eller minustecken.", "Jag kan förklara varför ett minustecken framför en parentes vänder tecknen inuti.", "Jag kan förenkla ett uttryck med flera parenteser, till exempel 2(x + 3) − (x − 1).", "Jag kan kontrollera en förenkling genom att sätta in ett värde på x."],
    ["Jag kan multiplicera en siffra med en parentes, till exempel 3(2x + 5).", "Jag kan multiplicera ihop två parenteser, till exempel (x + 2)(x + 3).", "Jag kan förklara multiplikationen av parenteser med en areamodell.", "Jag kan kontrollera min multiplikation genom att sätta in ett värde på x."],
    ["Jag kan förklara vad bas och exponent är och skriva ut potensen som upprepad multiplikation.", "Jag kan multiplicera och dividera potenser med samma bas, till exempel x² · x³.", "Jag kan förenkla en potens upphöjd till en potens, till exempel (x²)³.", "Jag kan förklara vad x⁰ är och vad en negativ exponent betyder."],
    ["Jag kan lösa en enkel ekvation med x i ett led, till exempel 3x + 5 = 20.", "Jag kan lösa en ekvation med x i båda leden.", "Jag kan förklara varför jag gör samma sak i båda leden.", "Jag kan kontrollera mitt svar genom att sätta in det i ekvationen."],
    ["Jag kan lösa en ekvation med en parentes, till exempel 2(x + 3) = 14.", "Jag kan lösa en ekvation med flera parenteser och minustecken framför dem.", "Jag kan välja om jag börjar med att lösa upp parentesen eller med att dela båda leden.", "Jag kan avgöra om en ekvation har ett, inget eller oändligt många svar."],
    ["Jag kan översätta ett ordproblem till en ekvation och förklara vad x står för.", "Jag kan lösa ekvationen och svara i den ursprungliga situationen.", "Jag kan pröva om svaret är rimligt, till exempel att en ålder inte kan vara negativ.", "Jag kan jämföra två alternativ med en ekvation, till exempel vilket abonnemang som är billigast."],
  ],
  "8-5": [
    ["Jag kan skriva sannolikheten för en händelse som bråk, decimaltal eller procent.", "Jag kan räkna ut sannolikheten för motsatsen till en händelse med 1 minus sannolikheten.", "Jag kan förklara varför sannolikheterna för alla utfall tillsammans är 1.", "Jag kan använda ett träd- eller tallista för att hitta alla utfall och deras sannolikheter."],
    ["Jag kan förklara skillnaden mellan oberoende och beroende händelser med egna exempel.", "Jag kan räkna ut sannolikheten för två oberoende händelser efter varandra, till exempel två tärningskast.", "Jag kan räkna ut sannolikheten när något dras utan återläggning och förklara hur antalet ändras.", "Jag kan avgöra om två händelser är oberoende genom att jämföra sannolikheter."],
    ["Jag kan räkna ut antalet kombinationer med multiplikationsprincipen, till exempel 3 tröjor och 4 byxor ger 12 plagg.", "Jag kan förklara skillnaden mellan kombinationer och permutationer, att ordningen spelar roll eller inte.", "Jag kan lista alla utfall systematiskt, till exempel med ett diagram.", "Jag kan använda kombinatorik för att räkna ut sannolikheten vid ett slumpat val."],
    ["Jag kan läsa av och tolka stapeldiagram, cirkeldiagram och linjediagram.", "Jag kan välja en lämplig diagramtyp för en datamängd och motivera valet.", "Jag kan räkna ut medelvärde, median, typvärde och variation ur data.", "Jag kan jämföra två datamängder med lägesmått och diagram."],
  ],
  "9-1": [
    ["Jag kan räkna i rätt ordning med alla fyra räknesätten och parenteser.", "Jag kan välja räknesätt i en textuppgift.", "Jag kan göra ett överslag för att kontrollera ett svar.", "Jag kan avrunda ett svar rimligt i en vardaglig situation."],
    ["Jag kan addera och subtrahera bråk med olika nämnare.", "Jag kan multiplicera och dividera bråk.", "Jag kan räkna med bråk i blandad form.", "Jag kan lösa en textuppgift där jag räknar med bråk."],
    ["Jag kan addera och subtrahera negativa tal, till exempel −4 − (−6).", "Jag kan multiplicera och dividera negativa tal, till exempel (−3) · (−5).", "Jag kan förklara varför minus gånger minus blir plus.", "Jag kan räkna i rätt ordning i ett uttryck med negativa tal."],
    ["Jag kan förenkla 2³ · 2⁴ med hjälp av potenslagarna.", "Jag kan förenkla 5⁶ ÷ 5² med hjälp av potenslagarna.", "Jag kan förklara vad a⁰ och (a²)³ blir.", "Jag kan räkna ut potenser med negativ bas, till exempel (−2)³."],
    ["Jag kan skriva 0,001 som en tiopotens.", "Jag kan förklara vad 10⁻² betyder.", "Jag kan skriva ett litet tal i grundpotensform, till exempel 0,00045.", "Jag kan jämföra små tal som är skrivna i grundpotensform."],
    ["Jag kan skriva tal i grundpotensform och tillbaka.", "Jag kan multiplicera tal i grundpotensform.", "Jag kan dividera tal i grundpotensform.", "Jag kan använda grundpotensform med miniräknaren."],
    ["Jag kan räkna ut kvadraten av ett tal, till exempel 13².", "Jag kan räkna ut kvadratroten ur ett kvadrattal, till exempel √144.", "Jag kan uppskatta en kvadratrot, till exempel att √50 är lite mer än 7.", "Jag kan förklara sambandet mellan en kvadrats area och dess sida."],
  ],
  "9-2": [
    ["Jag kan räkna ut andelen, delen och det hela i procentuppgifter.", "Jag kan skilja på procent och procentenheter.", "Jag kan räkna ut en procentuell förändring.", "Jag kan lösa en textuppgift med procent och förklara min lösning."],
    ["Jag kan skriva en förändringsfaktor för en ökning eller minskning, till exempel 1,15 eller 0,85.", "Jag kan räkna ut ett nytt värde med förändringsfaktor.", "Jag kan räkna med upprepade förändringar, till exempel 1,05⁴.", "Jag kan räkna ut den procentuella förändringen från en förändringsfaktor."],
    ["Jag kan förklara vad en funktion är med egna ord.", "Jag kan göra en värdetabell från en formel.", "Jag kan läsa av värden i en graf.", "Jag kan beskriva ett samband med en formel, en tabell och en graf."],
    ["Jag kan känna igen en linjär funktion i en graf.", "Jag kan läsa av k-värde och m-värde i y = kx + m.", "Jag kan rita grafen till en linjär funktion.", "Jag kan ta fram formeln för en rät linje från en graf."],
    ["Jag kan beskriva en vardaglig situation med en linjär funktion, till exempel en mobilavgift.", "Jag kan förklara vad k-värdet och m-värdet betyder i situationen.", "Jag kan använda formeln för att räkna ut ett värde.", "Jag kan jämföra två linjära funktioner och avgöra när den ena är bättre."],
  ],
  "9-3": [
    ["Jag kan beskriva ett mönster med en formel och förklara vad bokstaven står för.", "Jag kan räkna ut en terminals värde med en formel, till exempel den 20:e termen.", "Jag kan skriva ett vardagligt samband som ett uttryck, till exempel en avgift med startavgift och månadskostnad.", "Jag kan pröva om ett påstående om ett mönster stämmer genom att räkna med flera värden."],
    ["Jag kan förenkla uttryck med parenteser och minustecken, till exempel 3(2x − 1) − (x + 4).", "Jag kan multiplicera ihop parenteser, till exempel (x + 3)(x − 2).", "Jag kan använda kvadreringsreglerna och konjugatregeln, till exempel (x + 5)².", "Jag kan kontrollera en förenkling genom att sätta in ett värde på x."],
    ["Jag kan lösa ekvationer med parenteser och x i båda leden.", "Jag kan lösa en ekvation där x förekommer i bråk, till exempel x/3 + 1 = 5.", "Jag kan förklara i vilken ordning jag löser en ekvation och varför.", "Jag kan avgöra om en ekvation har ett, inget eller oändligt många svar."],
    ["Jag kan använda en ekvation för att räkna ut det ursprungliga värdet när jag vet en procentuell förändring.", "Jag kan förklara skillnaden mellan att öka med 20 % och att öka med 20 procentenheter.", "Jag kan räkna ut hur många procent en förändring är med hjälp av en ekvation.", "Jag kan lösa problem med upprepad procentuell förändring, till exempel ett pris som sänks två gånger."],
    ["Jag kan avgöra om två storheter är proportionella och förklara varför.", "Jag kan dela en mängd i ett givet förhållande, till exempel 2:3.", "Jag kan skala en ritning eller en bild i ett givet förhållande.", "Jag kan räkna ut enhetspris, hastighet eller täthet och använda dem för att jämföra."],
    ["Jag kan förklara vad lösningen till ett ekvationssystem är, att båda villkoren måste stämma.", "Jag kan lösa ett ekvationssystem grafiskt genom att rita linjerna och läsa av skärningspunkten.", "Jag kan lösa ett ekvationssystem med substitution.", "Jag kan lösa ett ekvationssystem med addition och kontrollera svaret i båda ekvationerna."],
  ],
  "9-4": [
    ["Jag kan spegla en figur i en linje i koordinatsystemet och ange de nya koordinaterna.", "Jag kan förklara vad en symmetrilinje är och hitta alla symmetrilinjer i en figur.", "Jag kan känna igen rotationssymmetri och säga hur många grader figuren kan vridas.", "Jag kan förklara vad som bevaras vid en spegling, att form och storlek är desamma."],
    ["Jag kan förklara vad en skala betyder och räkna om längder mellan ritning och verklighet.", "Jag kan avgöra om en skala gör större eller mindre, till exempel 5:1 jämfört med 1:500.", "Jag kan räkna ut en verklig area från en ritad area och tvärtom.", "Jag kan välja en lämplig skala för att rita ett klassrum på ett papper."],
    ["Jag kan hitta en gemensam nämnare och förlänga bråken i en ekvation.", "Jag kan lösa en ekvation där x förekommer med olika nämnare, till exempel x/2 + x/3 = 5.", "Jag kan bli av med nämnarna genom att multiplicera hela ekvationen med minsta gemensamma nämnare.", "Jag kan kontrollera svaret genom att sätta in det i ekvationen."],
    ["Jag kan avgöra om två figurer är likformiga och förklara vad som måste stämma.", "Jag kan räkna ut likformighetsförhållandet mellan två figurer.", "Jag kan förklara hur omkrets, area och volym förändras när en figur skalas.", "Jag kan använda likformighet för att bestämma en höjd som är svår att mäta direkt."],
    ["Jag kan förklara vad Pythagoras sats säger och när den gäller, bara i räta vinklade trianglar.", "Jag kan räkna ut hypotenusan när jag vet de två kateterna.", "Jag kan räkna ut en katet när jag vet hypotenusan och den andra kateten.", "Jag kan använda satsen för att avgöra om en triangel har en rät vinkel."],
  ],
  "9-5": [
    ["Jag kan använda negativa tal, bråk, procent och potenser i beräkningar.", "Jag kan välja en lämplig beräkningsmetod, huvudräkning, skriftlig beräkning eller räknare, och motivera valet.", "Jag kan bedöma om ett svar är rimligt med överslagsräkning.", "Jag kan använda och omvandla enheter i ett problem."],
    ["Jag kan skriva och förenkla uttryck som beskriver ett samband.", "Jag kan lösa ekvationer och ekvationssystem och pröva svaret.", "Jag kan beskriva ett mönster med en formel och använda den.", "Jag kan tolka vad en variabel och en koefficient betyder i en situation."],
    ["Jag kan räkna ut omkrets, area och volym av vanliga figurer och kroppar.", "Jag kan använda Pythagoras sats och likformighet för att bestämma längder.", "Jag kan hantera skalor och enhetsomvandlingar i geometriproblem.", "Jag kan motivera en geometrisk slutsats med satser jag kan."],
    ["Jag kan läsa av och tolka grafer som visar ett samband.", "Jag kan beskriva en linjär utveckling med lutning och startvärde.", "Jag kan räkna med proportionella samband och procentuell förändring.", "Jag kan jämföra två samband och säga när det ena är fördelaktigare."],
    ["Jag kan förstå ett problem, sortera informationen och välja en strategi.", "Jag kan lösa ett problem med flera steg och hålla reda på vad jag räknar ut.", "Jag kan pröva och justera en lösning när något inte stämmer.", "Jag kan motivera och presentera mitt svar så att en annan förstår."],
  ],
};

export const defaultQuestions = (grade: number, chapter: number, sectionIndex: number): string[] =>
  DEFAULT_QUESTIONS[`${grade}-${chapter}`]?.[sectionIndex] ?? [];

/** Teacher edits win; an empty saved list falls back to the default bank. */
export const resolveQuestions = (saved: string[] | null | undefined, fallback: string[]): string[] => {
  const clean = (saved ?? []).map((q) => q.trim()).filter(Boolean);
  return clean.length ? clean : fallback;
};

export const parseQuestions = (text: string): string[] =>
  text.split("\n").map((q) => q.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean);

export interface QuestionSummary {
  question: string;
  /** counts[v - 1] = number of students who chose level v (1–3). */
  counts: [number, number, number];
  answered: number;
}

/** Counts per question; a response saved for another question list only counts on matching texts. */
export const summarize = (questions: string[], responses: { questions: string[]; ratings: number[] }[]): QuestionSummary[] =>
  questions.map((question) => {
    const counts: QuestionSummary["counts"] = [0, 0, 0];
    for (const r of responses) {
      const i = r.questions.indexOf(question);
      const v = i >= 0 ? r.ratings[i] : undefined;
      if (isScaleValue(v)) counts[v - 1]++;
    }
    return { question, counts, answered: counts.reduce((a, b) => a + b, 0) };
  });
