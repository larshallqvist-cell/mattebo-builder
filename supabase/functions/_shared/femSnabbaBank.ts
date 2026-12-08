import type { Figure, Marking, Pack, Question } from "./femSnabba.ts";

type Item = { question: Omit<Question, "id">; marking: Marking };
const c = (prompt: string, options: string[], answer: string, explanation: string): Item => ({ question: { kind: "choice", prompt, options }, marking: { answer, explanation } });
const s = (prompt: string, answer: string, explanation: string, unit?: string, figure?: Figure): Item => ({ question: { kind: "short", prompt, unit, figure }, marking: { answer, explanation } });
const m = (prompt: string, left: string[], right: string[], answer: string[], explanation: string): Item => ({ question: { kind: "match", prompt, left, right }, marking: { answer, explanation } });
const e = (prompt: string, explanation: string): Item => ({ question: { kind: "explain", prompt }, marking: { explanation } });
const f = (kind: Figure["kind"], ...labels: string[]): Figure => ({ kind, labels });
const pack = (grade: number, section: number, title: string, items: Item[]): Pack => ({ key: `ak${grade}-3-${section}-v1`, grade, chapter: 3, section, title: `3.${section} ${title}`, questions: items.map((x, i) => ({ ...x.question, id: `q${i + 1}` })), marking: items.map((x) => x.marking) });

/** Published version keys are immutable: new content gets a new version, old rounds keep their facit. */
export const PACKS: Pack[] = [
  pack(6, 1, "Proportionalitet", [
    c("Vad är typiskt för ett proportionellt samband?", ["Dubbelt antal ger dubbelt värde", "Värdet är alltid lika stort", "Det finns alltid en startavgift"], "Dubbelt antal ger dubbelt värde", "Kvoten mellan storheterna är konstant."),
    c("Vilket samband är proportionellt?", ["Bananer för 20 kr/kg", "Taxi: 50 kr + 15 kr/km", "En persons ålder och längd"], "Bananer för 20 kr/kg", "Samma kilopris gäller oavsett antal kilo, utan startavgift."),
    s("Två pennor kostar 12 kr. Vad kostar fem pennor till samma styckpris?", "30", "En penna kostar 12 ÷ 2 = 6 kr. Fem kostar 5 · 6 = 30 kr.", "kr"),
    m("Äpplen kostar 10 kr/kg. Para ihop massa och pris.", ["1 kg", "3 kg", "5 kg"], ["50 kr", "10 kr", "30 kr"], ["10 kr", "30 kr", "50 kr"], "Priset är massan gånger 10."),
    e("En taxi kostar 40 kr i startavgift och 10 kr per kilometer. Varför är totalpriset inte proportionellt mot sträckan?", "Startavgiften gör att dubbla sträckan inte ger dubbla totalpriset. Vid 0 km är priset redan 40 kr."),
  ]),
  pack(6, 2, "Kombinationer", [
    c("Du väljer en av 3 tröjor och ett av 2 par byxor. Hur många klädval finns?", ["5", "6", "9"], "6", "Varje tröja kan kombineras med båda byxorna: 3 · 2 = 6."),
    c("Vilket verktyg hjälper dig att lista alla kombinationer?", ["Ett träddiagram", "En gradskiva", "En tallinje"], "Ett träddiagram", "Varje gren visar ett val och dess fortsättningar."),
    s("En glass har 4 smaker och 3 sorters strössel. Du väljer en smak och ett strössel. Hur många val finns?", "12", "4 · 3 = 12 kombinationer."),
    m("Para ihop antal val i två steg med antal kombinationer.", ["2 · 2", "2 · 3", "3 · 3"], ["9", "4", "6"], ["4", "6", "9"], "Multiplicera antalet alternativ i de två stegen."),
    e("Hur kan du vara säker på att ingen kombination glöms när du listar 3 tröjor och 2 par byxor?", "Gå systematiskt: kombinera varje tröja med båda byxorna, till exempel i ett träddiagram."),
  ]),
  pack(6, 3, "Numeriska uttryck", [
    c("Vad heter resultatet av en multiplikation?", ["Summa", "Produkt", "Kvot", "Differens"], "Produkt", "Faktor · faktor = produkt."),
    c("Vad räknar du först i 5 + 3 · 2?", ["5 + 3", "3 · 2", "5 · 2"], "3 · 2", "Multiplikation görs före addition."),
    s("Beräkna (4 + 2) · 3.", "18", "Parentesen först: 6 · 3 = 18."),
    m("Para ihop uttryck och värde.", ["2 + 3 · 4", "(2 + 3) · 4", "12 ÷ 3 + 2"], ["6", "20", "14"], ["14", "20", "6"], "Parenteser först, sedan multiplikation/division, sist addition/subtraktion."),
    e("Varför ger 3 + 2 · 4 och (3 + 2) · 4 olika svar?", "Utan parentes räknas 2 · 4 först och svaret blir 11. Med parentes räknas 3 + 2 först och svaret blir 20."),
  ]),
  pack(6, 4, "Uttryck med variabler", [
    c("Vad betyder 3x?", ["3 + x", "3 · x", "x ÷ 3"], "3 · x", "En siffra direkt framför en variabel betyder multiplikation."),
    c("Vilket uttryck betyder fem mer än x?", ["5x", "x − 5", "x + 5"], "x + 5", "Fem läggs till värdet på x."),
    s("Beräkna 2x + 3 när x = 4.", "11", "2 · 4 + 3 = 11."),
    m("Para ihop beskrivning och uttryck.", ["Dubbla x", "Tre mindre än x", "Hälften av x"], ["x ÷ 2", "2x", "x − 3"], ["2x", "x − 3", "x ÷ 2"], "Dubbla är gånger två, tre mindre är minus tre, hälften är delat med två."),
    e("Vad står bokstaven x för i ett matematiskt uttryck? Ge ett eget exempel.", "x står för ett tal eller en storhet vars värde kan variera. Exempel: x + 5 är fem mer än talet x."),
  ]),
  pack(6, 5, "Förenkla uttryck", [
    c("Förenkla 2x + 3x.", ["5x", "5x²", "6x"], "5x", "Två x och tre x är tillsammans fem x."),
    c("Vilket uttryck är lika med 3x + 2?", ["5x", "3x + 2", "5"], "3x + 2", "x-termer och vanliga tal är inte likadana termer."),
    s("Beräkna 4x − 3 när x = 5.", "17", "4 · 5 − 3 = 17."),
    m("Para ihop uttryck och förenkling.", ["x + x", "5x − 2x", "2x + 1 + x + 3"], ["3x + 4", "2x", "3x"], ["2x", "3x", "3x + 4"], "Samla x-termer för sig och konstanta tal för sig."),
    e("En elev skriver 3x + 2 = 5x. Förklara varför det inte stämmer.", "Tre x och två vanliga tal kan inte läggas ihop till fem x. Till exempel vid x = 2 blir vänsterledet 8 men högerledet 10."),
  ]),
  pack(6, 6, "Mönster", [
    c("Vilket tal kommer efter 3, 7, 11, 15?", ["18", "19", "20"], "19", "Talen ökar med fyra varje gång."),
    c("Vilket uttryck ger 2, 4, 6, 8 när n är 1, 2, 3, 4?", ["n + 2", "2n", "n²"], "2n", "Multiplicera numret n med två."),
    s("Ett mönster följer regeln 3n + 1. Vilket värde har figur nummer 5?", "16", "3 · 5 + 1 = 16."),
    m("Regeln är 2n + 1. Para ihop figurnummer och antal.", ["n = 1", "n = 3", "n = 5"], ["11", "3", "7"], ["3", "7", "11"], "Sätt in varje figurnummer i 2n + 1."),
    e("Talföljden är 5, 8, 11, 14. Beskriv hur du hittar nästa tal och hur du skulle kontrollera din regel.", "Lägg till tre varje gång. Nästa tal är 17. Kontrollera att ökningen är tre mellan alla givna tal."),
  ]),
  pack(6, 7, "Ekvationer", [
    c("Vad betyder likhetstecknet?", ["Räkna ut nästa tal", "Båda sidor har samma värde", "Höger sida är större"], "Båda sidor har samma värde", "I en ekvation är vänster och höger led lika stora."),
    c("Vilket x löser x + 8 = 15?", ["7", "8", "23"], "7", "15 − 8 = 7."),
    s("Lös 4x = 24. Vad är x?", "6", "Dela båda leden med 4: x = 6."),
    m("Para ihop ekvation och lösning.", ["x + 2 = 7", "3x = 12", "x − 6 = 2"], ["x = 8", "x = 5", "x = 4"], ["x = 5", "x = 4", "x = 8"], "Använd motsatt räknesätt och kontrollera genom insättning."),
    e("Du får x = 5 som lösning till 2x + 3 = 13. Hur kontrollerar du att det stämmer?", "Sätt in 5: 2 · 5 + 3 = 13, samma värde som högerledet."),
  ]),
  pack(7, 1, "Prefix och enheter", [
    c("Vad betyder prefixet centi-?", ["Hundra", "En hundradel", "En tiondel"], "En hundradel", "En centimeter är en hundradels meter."),
    c("Vilken enhet passar bäst för ett mynts tjocklek?", ["km", "m", "mm"], "mm", "Tjockleken är bara några millimeter."),
    s("Omvandla 2,5 m till centimeter.", "250", "En meter är 100 cm. 2,5 · 100 = 250.", "cm"),
    m("Para ihop lika stora mängder.", ["1 kg", "1 L", "1 cm"], ["10 mm", "1 000 g", "10 dl"], ["1 000 g", "10 dl", "10 mm"], "kilo betyder tusen, deci tiondel och milli tusendel."),
    e("Varför blir talet större när du omvandlar meter till centimeter, fast längden är densamma?", "Centimeter är mindre enheter, så fler behövs för att beskriva samma längd."),
  ]),
  pack(7, 2, "Längd och skala", [
    c("Vad betyder skala 1:100?", ["1 cm på bilden är 100 cm i verkligheten", "Bilden är 100 gånger större", "1 cm i verkligheten är 100 cm på bilden"], "1 cm på bilden är 100 cm i verkligheten", "Ritningen är en förminskning med faktor 100."),
    c("Vilken skala är en förstoring?", ["1:2", "1:100", "2:1"], "2:1", "Två längdenheter på bilden motsvarar en i verkligheten."),
    s("På en ritning i skala 1:100 är en vägg 4 cm. Hur lång är den i verkligheten, i meter?", "4", "4 · 100 = 400 cm = 4 m.", "m"),
    m("Skalan är 1:10. Para ihop bildens och verklighetens längder.", ["2 cm", "5 cm", "8 cm"], ["80 cm", "20 cm", "50 cm"], ["20 cm", "50 cm", "80 cm"], "Multiplicera bildens längd med tio."),
    e("En ritning i skala 1:50 visar en dörr som är 2 cm bred. Hur vet du om verklig bredd är 1 m eller 100 m?", "2 · 50 = 100 cm = 1 m. Samma enhet används först; en dörr på 100 m är också orimlig."),
  ]),
  pack(7, 3, "Vinklar", [
    c("Vilken vinkel är trubbig?", ["45°", "90°", "120°"], "120°", "En trubbig vinkel är större än 90° men mindre än 180°."),
    c("Hur stor är en rät vinkel?", ["45°", "90°", "180°"], "90°", "En rät vinkel är ett kvarts varv."),
    s("Två sidovinklar bildar en rak vinkel. Den ena är 65°. Hur stor är den andra?", "115", "180 − 65 = 115.", "°", f("angle", "65°", "?")),
    m("Para ihop vinkel och namn.", ["40°", "90°", "150°"], ["Trubbig", "Spetsig", "Rät"], ["Spetsig", "Rät", "Trubbig"], "Spetsig < 90°, rät = 90°, trubbig mellan 90° och 180°."),
    e("Varför behöver du kontrollera vilken skala du läser på gradskivan?", "Gradskivan har skalor i båda riktningarna. Läs från noll på det vinkelben som du utgår från."),
  ]),
  pack(7, 4, "Vinkelsumma", [
    c("Vilken är vinkelsumman i en triangel?", ["90°", "180°", "360°"], "180°", "En triangels tre vinklar är tillsammans 180°."),
    c("Vilken är vinkelsumman i en fyrhörning?", ["180°", "270°", "360°"], "360°", "En diagonal delar fyrhörningen i två trianglar: 2 · 180°."),
    s("En triangel har vinklarna 50° och 60°. Hur stor är den tredje?", "70", "180 − 50 − 60 = 70.", "°", f("triangle", "50°", "60°", "?")),
    m("Para ihop figur och vinkelsumma.", ["Triangel", "Fyrhörning", "Femhörning"], ["540°", "180°", "360°"], ["180°", "360°", "540°"], "En månghörning med n hörn kan delas i n − 2 trianglar."),
    e("Förklara med trianglar varför en fyrhörnings vinkelsumma är 360°.", "En diagonal delar den i två trianglar. Varje triangel har 180°, tillsammans 360°."),
  ]),
  pack(7, 5, "Omkrets", [
    c("Vad är omkrets?", ["Ytan inuti", "Längden runt figuren", "Hur mycket figuren rymmer"], "Längden runt figuren", "Omkrets är summan av längderna runt figurens kant."),
    c("Vilken formel ger en cirkels omkrets?", ["π · d", "π · r²", "d²"], "π · d", "Omkrets = π gånger diametern."),
    s("En rektangel är 6 cm lång och 4 cm bred. Beräkna omkretsen.", "20", "6 + 4 + 6 + 4 = 20.", "cm", f("rectangle", "6 cm", "4 cm")),
    m("Para ihop figur och omkrets.", ["Kvadrat, sida 3 cm", "Triangel, sidor 3, 4, 5 cm", "Rektangel, sidor 5 och 3 cm"], ["16 cm", "12 cm (kvadrat)", "12 cm (triangel)"], ["12 cm (kvadrat)", "12 cm (triangel)", "16 cm"], "Summera alla sidor. Kvadraten och triangeln har här samma omkrets."),
    e("Varför räcker det inte att räkna 6 + 4 när en rektangel har sidorna 6 cm och 4 cm?", "Rektangeln har fyra sidor: två av varje längd. Därför behövs 2 · (6 + 4)."),
  ]),
  pack(7, 6, "Area", [
    c("Vilken enhet passar för area?", ["cm", "cm²", "cm³"], "cm²", "Area mäts i kvadratenheter."),
    c("Vilken formel ger en triangels area?", ["b · h", "b · h ÷ 2", "b + h"], "b · h ÷ 2", "Triangeln är hälften av en parallellogram med samma bas och höjd."),
    s("En triangel har basen 8 cm och den vinkelräta höjden 3 cm. Beräkna arean.", "12", "8 · 3 ÷ 2 = 12.", "cm²", f("triangle", "8 cm", "h = 3 cm")),
    m("Para ihop figur och area.", ["Rektangel 4 × 3 cm", "Triangel b = 4, h = 3 cm", "Kvadrat, sida 4 cm"], ["16 cm²", "12 cm²", "6 cm²"], ["12 cm²", "6 cm²", "16 cm²"], "Rektangel: b · h. Triangel: b · h ÷ 2. Kvadrat: sida · sida."),
    e("Varför måste höjden vara vinkelrät mot basen när du räknar en triangels area?", "Höjden beskriver avståndet mellan basen och motstående hörn; en sned sida är inte detta avstånd."),
  ]),
  pack(8, 1, "Omkrets och area", [
    c("Vilken formel ger en parallellograms area?", ["Bas · vinkelrät höjd", "Alla sidor tillsammans", "Bas · sned sida"], "Bas · vinkelrät höjd", "En parallellogram kan göras om till en rektangel med samma bas och höjd."),
    c("En area är 24 cm². Vad anger talet?", ["Längden runt", "Antalet kvadratcentimeter som täcker ytan", "Antalet kubikcentimeter"], "Antalet kvadratcentimeter som täcker ytan", "Area beskriver yta, inte kantlängd eller volym."),
    s("En rektangel har arean 35 cm² och längden 7 cm. Hur bred är den?", "5", "Bredd = area ÷ längd = 35 ÷ 7.", "cm", f("rectangle", "7 cm", "?", "A = 35 cm²")),
    m("Para ihop beräkning och storhet.", ["2 · (l + b)", "l · b", "b · h ÷ 2"], ["Triangelns area", "Rektangelns omkrets", "Rektangelns area"], ["Rektangelns omkrets", "Rektangelns area", "Triangelns area"], "Omkrets summerar kantlängder, area beskriver ytan."),
    e("Två rektanglar har samma area. Måste de ha samma omkrets? Förklara gärna med ett exempel.", "Nej. 4 × 3 ger area 12 och omkrets 14, medan 6 × 2 ger area 12 och omkrets 16."),
  ]),
  pack(8, 2, "Cirkelns area", [
    c("Vilken formel ger cirkelns area?", ["πr²", "2πr", "πd"], "πr²", "Area = π gånger radien i kvadrat."),
    c("Vad händer med arean om radien fördubblas?", ["Den fördubblas", "Den fyrdubblas", "Den ändras inte"], "Den fyrdubblas", "(2r)² = 4r²."),
    s("En cirkel har radien 2 cm. Beräkna arean med π = 3,14.", "12.56", "3,14 · 2² = 12,56.", "cm²", f("circle", "r = 2 cm")),
    m("Para ihop del av cirkeln och andel av hela arean.", ["180° sektor", "90° sektor", "360° sektor"], ["Hela", "Hälften", "En fjärdedel"], ["Hälften", "En fjärdedel", "Hela"], "Sektorns andel är vinkeln delad med 360°."),
    e("En elev använder diametern i A = πr². Vad blir fel?", "r ska vara radien, hälften av diametern. Att använda diametern ger fyra gånger för stor area."),
  ]),
  pack(8, 3, "Volym och begränsningsarea", [
    c("Vad beskriver begränsningsarea?", ["Kroppens sammanlagda yta", "Hur mycket kroppen rymmer", "Bara bottenytan"], "Kroppens sammanlagda yta", "Alla kroppens sidoytor räknas med."),
    c("Vilken enhet passar för volym?", ["cm", "cm²", "cm³"], "cm³", "Volym mäts i kubikenheter."),
    s("Ett rätblock har längd 4 cm, bredd 3 cm och höjd 2 cm. Beräkna volymen.", "24", "4 · 3 · 2 = 24.", "cm³", f("box", "4 cm", "3 cm", "2 cm")),
    m("En kub har sidan 2 cm. Para ihop storhet och värde.", ["En sidoytas area", "Hela begränsningsarean", "Volymen"], ["8 cm³", "4 cm²", "24 cm²"], ["4 cm²", "24 cm²", "8 cm³"], "En sida: 2² = 4. Sex sidoytor: 24. Volym: 2³ = 8."),
    e("Vad är skillnaden mellan att räkna ut hur mycket en låda rymmer och hur mycket papper som täcker utsidan?", "Hur mycket den rymmer är volym, i kubikenheter. Papperet beror på begränsningsarean, i kvadratenheter."),
  ]),
  pack(8, 4, "Volymenheter", [
    c("Hur många cm³ är 1 dm³?", ["10", "100", "1 000"], "1 000", "1 dm = 10 cm, därför blir 1 dm³ = 10 · 10 · 10 cm³."),
    c("Vilket är lika med 1 cm³?", ["1 ml", "1 dl", "1 L"], "1 ml", "En milliliter är en kubikcentimeter."),
    s("Omvandla 2,5 dm³ till liter.", "2.5", "1 dm³ = 1 L, så talvärdet är oförändrat.", "L"),
    m("Para ihop lika stora volymer.", ["1 m³", "1 dm³", "1 cm³"], ["1 ml", "1 000 L", "1 L"], ["1 000 L", "1 L", "1 ml"], "1 m³ = 1 000 dm³ = 1 000 L."),
    e("Varför är 1 dm³ lika med 1 000 cm³ och inte 10 cm³?", "Alla tre längdriktningar omvandlas: 10 · 10 · 10 = 1 000."),
  ]),
  pack(8, 5, "Prisma och pyramid", [
    c("Vilken formel ger ett prismas volym?", ["Basarea · höjd", "Basarea + höjd", "Basarea · höjd ÷ 3"], "Basarea · höjd", "Prismat har samma tvärsnittsarea längs höjden."),
    c("En pyramid och ett prisma har samma basarea och höjd. Hur stor är pyramidens volym?", ["Lika stor", "Hälften", "En tredjedel"], "En tredjedel", "Pyramidens volym är B · h ÷ 3."),
    s("En pyramid har basarean 12 cm² och höjden 6 cm. Beräkna volymen.", "24", "12 · 6 ÷ 3 = 24.", "cm³", f("pyramid", "B = 12 cm²", "h = 6 cm")),
    m("Para ihop kropp och volym.", ["Prisma: B = 10, h = 3", "Pyramid: B = 10, h = 3", "Prisma: B = 10, h = 6"], ["60 cm³", "30 cm³", "10 cm³"], ["30 cm³", "10 cm³", "60 cm³"], "Måtten anges i cm² och cm. Prisma: B · h. Pyramid: B · h ÷ 3."),
    e("Vad menas med basarea, och varför kan du inte bara multiplicera en baslängd med höjden för att få volym?", "Basarea är hela basytans area i kvadratenheter. En längd gånger en höjd ger bara area, inte volym."),
  ]),
  pack(8, 6, "Cylinder, kon och klot", [
    c("Vilken formel ger en cylinders volym?", ["πr²h", "2πr", "πrh"], "πr²h", "Basen är en cirkel med area πr²; multiplicera med höjden."),
    c("En kon och en cylinder har samma basradie och höjd. Vilket stämmer?", ["Konen rymmer lika mycket", "Konen rymmer en tredjedel", "Konen rymmer tre gånger så mycket"], "Konen rymmer en tredjedel", "Konens volym = πr²h ÷ 3."),
    s("En cylinder har radien 2 cm och höjden 5 cm. Beräkna volymen med π = 3,14.", "62.8", "3,14 · 2² · 5 = 62,8.", "cm³", f("cylinder", "r = 2 cm", "h = 5 cm")),
    m("Para ihop kropp och volymformel.", ["Cylinder", "Kon", "Klot"], ["4πr³ ÷ 3", "πr²h", "πr²h ÷ 3"], ["πr²h", "πr²h ÷ 3", "4πr³ ÷ 3"], "Cylinder och kon har en bas och höjd. Klotets volym bestäms av radien."),
    e("Om radien i en cylinder fördubblas men höjden är oförändrad, hur förändras volymen? Förklara.", "Volymen fyrdubblas eftersom basarean innehåller r² och (2r)² = 4r²."),
  ]),
  pack(9, 1, "Mönster och uttryck", [
    c("Vilket uttryck ger talföljden 3, 5, 7, 9 när n börjar på 1?", ["2n + 1", "3n", "n + 3"], "2n + 1", "Vid n = 1 blir det 3 och sedan ökar värdet med 2."),
    c("Ett abonnemang kostar 50 kr i startavgift och 20 kr per månad. Vilket uttryck ger kostnaden för n månader?", ["70n", "50 + 20n", "20 + 50n"], "50 + 20n", "Startavgiften räknas en gång och månadskostnaden n gånger."),
    s("Beräkna den 20:e termen med regeln 3n − 2.", "58", "3 · 20 − 2 = 58."),
    m("Regeln är 4n + 1. Para ihop n och värde.", ["n = 1", "n = 2", "n = 3"], ["13", "5", "9"], ["5", "9", "13"], "Sätt in n i uttrycket."),
    e("Hur kontrollerar du att formeln 2n + 1 passar talföljden 3, 5, 7, 9?", "Sätt in n = 1, 2, 3, 4 och kontrollera att alla fyra värden stämmer."),
  ]),
  pack(9, 2, "Förenkla uttryck", [
    c("Förenkla 3(x + 2) − x.", ["2x + 6", "2x + 2", "3x + 6"], "2x + 6", "3x + 6 − x = 2x + 6."),
    c("Vad är (x + 3)²?", ["x² + 9", "x² + 6x + 9", "2x + 6"], "x² + 6x + 9", "(x + 3)(x + 3) ger x² + 3x + 3x + 9."),
    s("Beräkna 2(x + 3) − (x − 1) när x = 4.", "11", "2 · 7 − 3 = 11. Förenklat blir uttrycket x + 7."),
    m("Para ihop uttryck och förenkling.", ["2(x + 3)", "−(x − 4)", "(x + 2)(x − 2)"], ["x² − 4", "2x + 6", "−x + 4"], ["2x + 6", "−x + 4", "x² − 4"], "Multiplicera in faktorn, byt båda tecknen vid minus och använd konjugatregeln."),
    e("Varför måste båda tecknen ändras när du tar bort parentesen i −(x − 4)?", "Minustecknet betyder multiplikation med −1. Därför blir x till −x och −4 till +4."),
  ]),
  pack(9, 3, "Ekvationer", [
    c("Vilken operation är bra att börja med i x/3 + 1 = 5?", ["Subtrahera 1 i båda leden", "Multiplicera bara x med 3", "Addera 1 i vänster led"], "Subtrahera 1 i båda leden", "Då får du x/3 = 4 och kan multiplicera båda leden med 3."),
    c("Vilken ekvation saknar lösning?", ["x + 2 = x + 5", "2x = 6", "x + 2 = x + 2"], "x + 2 = x + 5", "Efter att x tagits bort står 2 = 5, vilket aldrig stämmer."),
    s("Lös 2(x + 3) = 14. Vad är x?", "4", "Dela med 2: x + 3 = 7. Subtrahera 3: x = 4."),
    m("Para ihop ekvation och lösning.", ["3x + 2 = 11", "x/2 = 4", "2x + 1 = x + 6"], ["x = 5", "x = 3", "x = 8"], ["x = 3", "x = 8", "x = 5"], "Gör samma operation i båda leden och kontrollera med insättning."),
    e("Varför behöver du göra samma sak i båda leden när du löser en ekvation?", "För att likheten ska bevaras. Om bara ett led ändras kan ekvationen få ett annat eller felaktigt samband."),
  ]),
  pack(9, 4, "Ekvationer med procent", [
    c("Ett pris x höjs med 20 %. Vilket uttryck ger det nya priset?", ["x + 20", "1,2x", "0,8x"], "1,2x", "100 % + 20 % = 120 % = förändringsfaktor 1,2."),
    c("En andel ökar från 40 % till 50 %. Hur många procentenheter är ökningen?", ["10", "25", "50"], "10", "Procentenheter är skillnaden mellan procentsatserna: 50 − 40."),
    s("Efter 20 % rabatt kostar en vara 160 kr. Vad var ursprungspriset?", "200", "0,8x = 160, alltså x = 160 ÷ 0,8 = 200.", "kr"),
    m("Para ihop förändring och faktor.", ["Ökning 10 %", "Minskning 25 %", "Ökning 50 %"], ["1,5", "1,1", "0,75"], ["1,1", "0,75", "1,5"], "Lägg till eller dra ifrån förändringens andel från 1."),
    e("Varför blir det inte samma pris efter först 10 % höjning och sedan 10 % sänkning?", "Sänkningen räknas på det högre priset. Faktorerna ger 1,1 · 0,9 = 0,99, alltså 1 % lägre än från början."),
  ]),
  pack(9, 5, "Proportionalitet", [
    c("Vilken formel visar proportionalitet?", ["y = 3x", "y = 3x + 2", "y = x²"], "y = 3x", "Kvoten y/x är konstant och grafen går genom origo."),
    c("Saft blandas i förhållandet 1:4, koncentrat till vatten. Hur många delar är blandningen totalt?", ["3", "4", "5"], "5", "En del koncentrat plus fyra delar vatten blir fem delar."),
    s("Dela 30 kr i förhållandet 2:3. Hur stor är den mindre delen?", "12", "Fem delar totalt: 30 ÷ 5 = 6 kr per del. Två delar är 12 kr.", "kr"),
    m("Äpplen kostar 24 kr/kg. Para ihop massa och pris.", ["0,5 kg", "1 kg", "2 kg"], ["48 kr", "12 kr", "24 kr"], ["12 kr", "24 kr", "48 kr"], "Priset är 24 gånger antalet kilogram."),
    e("Hur kan du avgöra om en tabell visar proportionalitet?", "Kontrollera att kvoten mellan motsvarande värden är samma i varje rad för icke-nollvärden. Vid noll ska också det andra värdet vara noll."),
  ]),
  pack(9, 6, "Ekvationssystem", [
    c("Vad måste en lösning till ett ekvationssystem uppfylla?", ["Bara första ekvationen", "Båda ekvationerna samtidigt", "Att x och y är lika"], "Båda ekvationerna samtidigt", "Samma par av värden måste fungera i båda ekvationerna."),
    c("Vad motsvarar lösningen grafiskt för två linjer som skär varandra?", ["Skärningspunkten", "Origo varje gång", "Linjernas lutningar"], "Skärningspunkten", "Där har båda linjerna samma x- och y-värde."),
    s("Systemet är x + y = 7 och x − y = 1. Vad är x?", "4", "Addera ekvationerna: 2x = 8, alltså x = 4 och y = 3."),
    m("Systemet är y = 2x och x + y = 6. Para ihop x med y enligt första ekvationen.", ["x = 1", "x = 2", "x = 3"], ["y = 6", "y = 2", "y = 4"], ["y = 2", "y = 4", "y = 6"], "y är dubbla x. Bara x = 2 och y = 4 uppfyller också x + y = 6."),
    e("Förklara hur du kontrollerar att x = 4 och y = 3 löser x + y = 7 och x − y = 1.", "Sätt in värdena i båda: 4 + 3 = 7 och 4 − 3 = 1. Båda villkoren stämmer."),
  ]),
];