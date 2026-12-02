// Server-only task bank for Mängdträning åk 6 (from the teacher's PDF material, open questions replaced by
// calculations). Never import this from src/: answers must not ship to the browser.
import { parseFrac, type Part, type Task } from "./exercises/mangdtraning.ts";

const fr = (s: string) => { const p = parseFrac(s); if (!p) throw new Error(`bad number ${s}`); return p.value; };
const frac = (s: string, form: "any" | "mixed" | "fraction" | "integer", extra: Partial<Extract<Part, { kind: "frac" }>> = {}): Part => ({ kind: "frac", ...fr(s), form, ...extra });
const toMixed = (x: string): Task => ({ q: `Skriv ${x} i blandad form.`, parts: [frac(x, "mixed")] });
const toFrac = (x: string, q = `Skriv ${x} i bråkform.`): Task => ({ q, parts: [frac(x, "fraction")] });
const toInt = (x: string): Task => ({ q: `Skriv ${x} som heltal.`, parts: [frac(x, "integer")] });
const dec = (x: string, q = `Skriv ${x} i decimalform.`, suffix?: string): Task => { const f = fr(x); return { q, parts: [{ kind: "num", value: f.n / f.d, suffix }] }; };
const frLow = (x: string, q = `Skriv ${x} i bråkform. Förkorta.`): Task => ({ q, parts: [frac(x, "fraction", { lowest: true })] });
const mxLow = (x: string, q = `Skriv ${x} i blandad form.`, suffix?: string): Task => ({ q, parts: [frac(x, "mixed", { lowest: true, suffix })] });
const choose = (q: string, options: string[], answer: number): Task => ({ q, parts: [{ kind: "choice", options, answer }] });

const kr = (q: string, value: number): Task => ({ q, parts: [{ kind: "num", value, suffix: "kr" }] });
const val = (q: string, value: number): Task => ({ q, parts: [{ kind: "num", value }] });
const factor = (q: string, value: number): Task => ({ q, parts: [{ kind: "num", label: "Faktor", value }] });
const DIR = ["höjning", "sänkning"];
const change = (q: string, up: boolean, pct: number): Task => ({ q, parts: [{ kind: "choice", options: DIR, answer: up ? 0 : 1 }, { kind: "num", label: "Hur många procent?", value: pct, suffix: "%" }] });
const pctOf = (q: string, value: number, tol?: number): Task => ({ q, parts: [{ kind: "num", value, suffix: "%", tol }] });

const PE = "pe" as const, P = "%" as const;
/** Single answer where the student must write the unit (% or procentenheter) themselves. */
const unit = (q: string, value: number, u: "%" | "pe", tol?: number): Task => ({ q, parts: [{ kind: "num", value, unit: u, tol }] });
const both = (q: string, pe: number, pct: number, tol?: number): Task => ({ q, parts: [{ kind: "num", label: "Procentenheter:", value: pe, suffix: "procentenheter" }, { kind: "num", label: "Procent:", value: pct, suffix: "%", tol }] });
const R = 0.06; // accepts 33,3 / 33,33 for repeating decimals, as the facit allows rounding

const AREA1: Task[] = [
  ...["11/4", "17/5", "23/6", "19/3", "29/8", "31/7", "25/4", "37/9", "43/10", "35/6"].map(toMixed),
  ...["2 1/3", "3 2/5", "4 1/6", "2 5/7", "5 3/8", "3 4/9", "6 1/4", "4 5/6", "7 2/3", "1 7/8"].map((x) => toFrac(x)),
  ...["41/5", "50/7", "67/8", "53/6", "74/9"].map(toMixed),
  ...["5 7/10", "8 3/5", "9 5/12"].map((x) => toFrac(x)),
  toFrac("3 1/4", "Skriv 3 1/4 som ett enda bråk."), toFrac("2 4/5", "Skriv 2 4/5 som ett enda bråk."),
  ...["16/3", "28/5", "39/4", "46/7", "59/8", "65/9"].map(toMixed),
  ...["3 2/3", "4 3/7", "6 5/8", "7 4/9", "2 7/11", "5 5/6"].map((x) => toFrac(x)),
  choose("Vilket är störst: 17/4 eller 4 1/5?", ["17/4", "4 1/5"], 0),
  choose("Vilket är minst: 23/6 eller 3 5/8?", ["23/6", "3 5/8"], 1),
  ...["32/4", "45/5", "28/4"].map(toInt),
  ...["51/10", "83/12", "95/8"].map(toMixed),
  ...["10 2/3", "12 5/7", "8 7/9", "9 11/12", "6 3/10"].map((x) => toFrac(x)),
  { q: "En pizza delas i 8 lika stora bitar. Du äter 11 bitar. Skriv mängden du ätit i blandad form.", parts: [frac("11/8", "mixed", { suffix: "pizzor" })] },
  { q: "Ett band är 17 meter långt. Varje bit är 3 meter. Hur många hela bitar blir det och hur många meter blir över?", parts: [{ kind: "num", label: "Hela bitar:", value: 5, suffix: "st" }, { kind: "num", label: "Över:", value: 2, suffix: "m" }] },
  toMixed("89/10"), toFrac("7 5/8"), toMixed("107/12"),
];

const AREA2: Task[] = [
  ...["1/2", "1/4", "3/4", "1/5", "2/5", "4/5", "1/10", "7/10", "3/20", "7/20"].map((x) => dec(x)),
  ...["0,6", "0,25", "0,8", "0,35", "0,75"].map((x) => frLow(x)),
  ...["1 1/2", "2 1/4", "3 3/4", "1 2/5", "4 3/5"].map((x) => dec(x)),
  frLow("0,4", "Skriv 0,4 i bråkform."), frLow("1,2", "Skriv 1,2 i bråkform."),
  mxLow("2,75"), mxLow("3,6"),
  frLow("0,125", "Skriv 0,125 i bråkform."), frLow("0,05", "Skriv 0,05 i bråkform."),
  ...["2 3/10", "5 7/20", "3/8", "7/8"].map((x) => dec(x)),
  ...["0,2", "0,45", "0,125", "0,625"].map((x) => frLow(x, `Skriv ${x} i bråkform.`)),
  ...["1,75", "2,4", "4,125"].map((x) => mxLow(x)),
  ...["2 7/8", "6 3/4", "3 9/20"].map((x) => dec(x)),
  ...["9/4", "13/5", "17/8"].map((x): Task => { const f = fr(x); return { q: `Skriv ${x} i blandad form och decimalform.`, parts: [frac(x, "mixed", { label: "Blandad form:", lowest: true }), { kind: "num", label: "Decimalform:", value: f.n / f.d }] }; }),
  ...["2,25", "3,05"].map((x): Task => ({ q: `Skriv ${x} i bråkform och blandad form.`, parts: [frac(x, "fraction", { label: "Bråkform:", lowest: true }), frac(x, "mixed", { label: "Blandad form:", lowest: true })] })),
  choose("Vilket är störst: 3/5 eller 0,58?", ["3/5", "0,58"], 0),
  choose("Vilket är minst: 7/8 eller 0,9?", ["7/8", "0,9"], 0),
  choose("Sätt i storleksordning, minst först: 0,7; 3/4; 2/3.", ["0,7; 2/3; 3/4", "2/3; 0,7; 3/4", "3/4; 0,7; 2/3", "2/3; 3/4; 0,7"], 1),
  choose("Sätt i storleksordning, störst först: 1 1/4; 1,3; 6/5.", ["1 1/4; 1,3; 6/5", "6/5; 1 1/4; 1,3", "1,3; 1 1/4; 6/5", "1,3; 6/5; 1 1/4"], 2),
  frLow("0,375", "Skriv 0,375 i bråkform och förkorta."),
  dec("2 1/8"),
  { q: "Skriv 5/4 i blandad form och decimalform.", parts: [frac("5/4", "mixed", { label: "Blandad form:", lowest: true }), { kind: "num", label: "Decimalform:", value: 1.25 }] },
  dec("11/20"),
  frLow("0,15", "Skriv 0,15 i bråkform och förkorta."),
  mxLow("2,5", "En sträcka är 2,5 m. Skriv längden i blandad form.", "m"),
  dec("1 3/4", "En flaska innehåller 1 3/4 liter. Skriv mängden i decimalform.", "liter"),
  choose("Vilket tal är lika med 2 6/10: 2,06 eller 2,6?", ["2,06", "2,6"], 1),
  dec("1 7/8"),
  frLow("0,65", "Skriv 0,65 i bråkform. Förkorta så långt det går."),
  dec("4 3/8"),
];

const AREA3: Task[] = [
  kr("En vara kostar 200 kr. Priset höjs med 10 %. Vad blir det nya priset?", 220),
  kr("En cykel kostar 1 000 kr. Priset sänks med 20 %. Nytt pris?", 800),
  kr("En lön på 20 000 kr höjs med 5 %. Ny lön?", 21000),
  kr("En jacka kostar 800 kr och reas med 25 %. Reapris?", 600),
  kr("En avgift på 400 kr höjs med 15 %. Ny avgift?", 460),
  kr("Ett spel kostar 500 kr och sänks med 30 %. Nytt pris?", 350),
  kr("En vara kostar 150 kr. Höj med 8 %. Nytt pris?", 162),
  kr("En vara kostar 600 kr. Sänk med 5 %. Nytt pris?", 570),
  kr("Ett abonnemang kostar 250 kr. Det höjs med 12 %. Ny kostnad?", 280),
  kr("En vara kostar 900 kr. Den sänks med 40 %. Nytt pris?", 540),
  ...([["höjning", 10, 1.1], ["sänkning", 25, 0.75], ["höjning", 6, 1.06], ["sänkning", 8, 0.92], ["höjning", 50, 1.5], ["sänkning", 15, 0.85], ["höjning", 2, 1.02], ["sänkning", 60, 0.4]] as const)
    .map(([w, p, f]) => factor(`Vilken förändringsfaktor motsvarar en ${w} med ${p} %?`, f)),
  ...([["1,20", true, 20], ["0,75", false, 25], ["1,08", true, 8], ["0,92", false, 8], ["1,5", true, 50], ["0,4", false, 60], ["1,01", true, 1], ["0,98", false, 2], ["2,0", true, 100], ["0,1", false, 90]] as const)
    .map(([f, up, p]) => change(`En faktor är ${f}. Vilken förändring innebär den?`, up, p)),
  factor("Ange förändringsfaktorn för en höjning med 7 %.", 1.07),
  factor("Ange förändringsfaktorn för en sänkning med 7 %.", 0.93),
  kr("En vara kostar 300 kr. Förändringsfaktorn är 1,15. Vad blir nya priset?", 345),
  kr("En vara kostar 800 kr. Förändringsfaktorn är 0,9. Vad blir nya priset?", 720),
  kr("Ett pris på 1 200 kr ändras med faktorn 1,25. Nytt pris?", 1500),
  kr("En avgift på 600 kr ändras med faktorn 0,7. Ny avgift?", 420),
  kr("En vara kostar 450 kr. Faktorn är 1,04. Nytt pris?", 468),
  kr("En vara kostar 2 000 kr. Faktorn är 0,85. Nytt pris?", 1700),
  val("Ett värde på 80 ökar med faktorn 1,5. Nytt värde?", 120),
  val("Ett värde på 250 minskar med faktorn 0,6. Nytt värde?", 150),
  kr("En tröja kostar 400 kr efter en sänkning med 20 %. Vad kostade den före sänkningen?", 500),
  kr("Ett pris blir 660 kr efter en höjning med 10 %. Vad var ursprungspriset?", 600),
  factor("En vara kostade 500 kr och kostar nu 600 kr. Vilken förändringsfaktor har använts?", 1.2),
  factor("En vara kostade 800 kr och kostar nu 680 kr. Vilken förändringsfaktor har använts?", 0.85),
  pctOf("Ett värde ändras från 50 till 65. Hur stor är höjningen i procent?", 30),
  pctOf("Ett värde ändras från 120 till 90. Hur stor är sänkningen i procent?", 25),
  { q: "Ett pris går från 400 kr till 500 kr. Ange förändringsfaktor och procentuell förändring.", parts: [{ kind: "num", label: "Faktor:", value: 1.25 }, { kind: "choice", options: DIR, answer: 0 }, { kind: "num", label: "Hur många procent?", value: 25, suffix: "%" }] },
  { q: "Ett pris går från 500 kr till 400 kr. Ange förändringsfaktor och procentuell förändring.", parts: [{ kind: "num", label: "Faktor:", value: 0.8 }, { kind: "choice", options: DIR, answer: 1 }, { kind: "num", label: "Hur många procent?", value: 20, suffix: "%" }] },
  change("En faktor är 1,32. Beskriv förändringen i procent.", true, 32),
  change("En faktor är 0,65. Beskriv förändringen i procent.", false, 35),
  kr("En vara kostar 750 kr. Priset höjs med 10 %. Vad blir priset?", 825),
  kr("En vara kostar 750 kr. Priset sänks med 10 %. Vad blir priset?", 675),
  kr("En vara kostar 1 000 kr. Priset höjs med 20 % och sänks sedan med 20 %. Vad blir slutpriset?", 960),
  kr("En cykel kostar 2 400 kr. Den reas med 25 %. Vad blir reapriset?", 1800),
  kr("Ett pris på 900 kr höjs med 12 %. Räkna med förändringsfaktor. Vad blir det nya priset?", 1008),
  val("Ett värde på 160 minskar med 35 %. Räkna med förändringsfaktor. Vad blir det nya värdet?", 104),
  change("En faktor är 0,83. Är det höjning eller sänkning? Hur stor?", false, 17),
  change("En faktor är 1,006. Är det höjning eller sänkning? Hur stor?", true, 0.6),
  change("Vilken förändring i procent motsvarar faktorn 1,8?", true, 80),
  factor("En vara kostar 600 kr. Vilken faktor används om priset blir 720 kr?", 1.2),
  factor("En vara kostar 600 kr. Vilken faktor används om priset blir 510 kr?", 0.85),
  factor("En vara kostar 800 kr och priset sänks till 680 kr. Vilken förändringsfaktor har använts?", 0.85),
];

const AREA4: Task[] = [
  unit("En ränta ändras från 4 % till 5 %. Hur många procentenheter har den ökat?", 1, PE),
  unit("En ränta ändras från 4 % till 5 %. Hur stor är ökningen i procent?", 25, P),
  unit("Andelen ökar från 20 % till 25 %. Hur många procentenheter?", 5, PE),
  unit("Andelen ökar från 20 % till 25 %. Hur stor är ökningen i procent?", 25, P),
  unit("Ett pris sänks från 80 kr till 60 kr. Hur många procent är sänkningen?", 25, P),
  unit("En andel minskar från 50 % till 40 %. Hur många procentenheter?", 10, PE),
  unit("En andel minskar från 50 % till 40 %. Hur stor är minskningen i procent?", 20, P),
  unit("Räntan går från 2 % till 3 %. Ange förändringen i procentenheter.", 1, PE),
  unit("Räntan går från 2 % till 3 %. Ange ökningen i procent.", 50, P),
  unit("Andelen elever som cyklar ökar från 30 % till 36 %. Hur många procentenheter?", 6, PE),
  unit("Andelen elever som cyklar ökar från 30 % till 36 %. Hur stor är ökningen i procent?", 20, P),
  unit("Ett pris går från 200 kr till 250 kr. Hur stor är ökningen i procent?", 25, P),
  unit("Ett pris går från 250 kr till 200 kr. Hur stor är sänkningen i procent?", 20, P),
  unit("En ränta går från 6 % till 4 %. Hur många procentenheter minskar den?", 2, PE),
  unit("En ränta går från 6 % till 4 %. Hur stor är minskningen i procent?", 33.33, P, R),
  both("En andel ökar från 10 % till 15 %. Ange både procentenheter och procentuell ökning.", 5, 50),
  both("En andel minskar från 40 % till 30 %. Ange både procentenheter och procentuell minskning.", 10, 25),
  unit("En ränta ökar från 2 % till 5 %. Hur många procentenheter har den ökat?", 3, PE),
  unit("En vara kostar 400 kr. Priset höjs till 460 kr. Hur stor är höjningen i procent?", 15, P),
  unit("En vara kostar 600 kr. Priset sänks till 510 kr. Hur stor är sänkningen i procent?", 15, P),
  choose("En ränta går från 5 % till 6 %. Är ökningen 1 % eller 1 procentenhet?", ["1 %", "1 procentenhet"], 1),
  unit("En ränta går från 5 % till 6 %. Hur stor är ökningen i procent?", 20, P),
  unit("En andel ökar från 25 % till 30 %. Hur stor är ökningen i procent?", 20, P),
  unit("En andel minskar från 80 % till 60 %. Hur stor är minskningen i procent?", 25, P),
  unit("Ett pris ökar från 1 000 kr till 1 100 kr. Ange procentuell förändring.", 10, P),
  unit("Ett pris minskar från 1 000 kr till 850 kr. Ange procentuell förändring.", 15, P),
  unit("En andel går från 12 % till 9 %. Ange förändringen i procentenheter.", 3, PE),
  unit("En andel går från 12 % till 9 %. Ange minskningen i procent.", 25, P),
  unit("Räntan höjs från 3,5 % till 4 %. Hur många procentenheter?", 0.5, PE),
  unit("Räntan höjs från 3,5 % till 4 %. Hur stor är höjningen i procent?", 14.29, P, R),
  both("En ränta sänks från 8 % till 6 %. Beräkna minskningen i procentenheter och procent.", 2, 25),
  both("En ränta höjs från 1,5 % till 2 %. Beräkna ökningen i procentenheter och procent.", 0.5, 33.33, R),
  both("Andelen godkända ökar från 60 % till 75 %. Beräkna båda förändringarna.", 15, 25),
  both("Andelen som väljer buss minskar från 40 % till 32 %. Beräkna båda förändringarna.", 8, 20),
  unit("Ett pris ökar från 80 kr till 100 kr. Hur många procent ökar det?", 25, P),
  unit("Ett pris minskar från 120 kr till 90 kr. Hur många procent minskar det?", 25, P),
  choose("En andel ökar från 5 % till 10 %. Är det en ökning med 5 % eller 100 %?", ["5 %", "100 %"], 1),
  both("En ränta går från 4 % till 4,5 %. Beräkna procentenheter och procentuell ökning.", 0.5, 12.5),
  both("En andel minskar från 75 % till 60 %. Beräkna procentenheter och procentuell minskning.", 15, 20),
  unit("Ett pris går från 50 kr till 55 kr. Beräkna procentuell förändring.", 10, P),
  unit("Ett pris går från 55 kr till 50 kr. Beräkna procentuell förändring.", 9.09, P, R),
  unit("En andel ökar från 16 % till 20 %. Ange ökningen i procentenheter.", 4, PE),
  unit("En andel ökar från 16 % till 20 %. Ange ökningen i procent.", 25, P),
  { q: "En ränta är 3 %. Den höjs med 2 procentenheter. Vad blir räntan?", parts: [{ kind: "num", label: "Ny ränta:", value: 5, suffix: "%" }] },
  { q: "En andel är 40 %. Den sänks med 25 %. Vad blir den nya andelen?", parts: [{ kind: "num", label: "Ny andel:", value: 30, suffix: "%" }] },
  { q: "En ränta är 4 %. Den höjs med 25 %. Vad blir den nya räntan?", parts: [{ kind: "num", label: "Ny ränta:", value: 5, suffix: "%" }] },
  { q: "En andel är 60 %. Den minskar med 10 procentenheter. Vad blir den nya andelen?", parts: [{ kind: "num", label: "Ny andel:", value: 50, suffix: "%" }] },
  { q: "En andel är 60 %. Den minskar med 10 %. Vad blir den nya andelen?", parts: [{ kind: "num", label: "Ny andel:", value: 54, suffix: "%" }] },
  unit("En ränta är 2 %. Den fördubblas. Hur många procentenheter ökar den?", 2, PE),
  unit("En ränta är 2 %. Den fördubblas. Hur stor är ökningen i procent?", 100, P),
  kr("Ett pris på 100 kr ökar med 20 % och minskar därefter med 20 %. Vad blir slutpriset?", 96),
  both("En andel går från 20 % till 10 %. Ange både procentenheter och procentuell förändring.", 10, 50),
  both("En andel går från 10 % till 20 %. Ange både procentenheter och procentuell förändring.", 10, 100),
  unit("En ränta går från 2 % till 4 %. Hur stor är ökningen i procent?", 100, P),
  unit("En andel går från 40 % till 45 %. Hur stor är ökningen i procent?", 12.5, P),
  unit("En ränta ändras från 4 % till 5 %. Ange ökningen i procent.", 25, P),
  both("En andel ändras från 35 % till 28 %. Skriv både förändringen i procentenheter och procent.", 7, 20),
  both("En andel ändras från 28 % till 35 %. Skriv både förändringen i procentenheter och procent.", 7, 25),
  unit("En andel minskar från 20 % till 15 %. Beräkna minskningen i procentenheter.", 5, PE),
  unit("En andel minskar från 20 % till 15 %. Beräkna minskningen i procent.", 25, P),
];

export const BANK: Record<string, Record<string, Task[]>> = {
  ak6: { brak_blandad: AREA1, brak_decimal: AREA2, forandringsfaktor: AREA3, procent_enheter: AREA4 },
};
