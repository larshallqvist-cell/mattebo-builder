/** Uppgiftsfabriken – Taluppfattning och aritmetik. */
import { F, MINUS, NAMES, NB, X, add, calc, cmp, dec, div, fr, gcd, int, lcm, mul, reason, sub, until, type Frac, type Gen, type Subtopic } from "./core";

const ng = (n: number) => (n < 0 ? `(${int(n)})` : int(n));
const primeFactors = (n: number) => { const out: number[] = []; for (let p = 2; n > 1; p++) while (n % p === 0) { out.push(p); n /= p; } return out; };
const digitSum = (n: number) => String(n).split("").reduce((s, c) => s + Number(c), 0);
/** a · 10^e with 1 ≤ a < 10, written the Swedish way. */
const sci = (m: Frac, e: number) => `${dec(m)} · 10^{${int(e)}}`;
const tenPow = (e: number) => (e >= 0 ? fr(10 ** e) : fr(1, 10 ** -e));
const mant = (r: { int(a: number, b: number): number }) => fr(r.int(11, 99), 10);

const prioritet: Subtopic = {
  id: "aritmetik-prioritet", area: "aritmetik", name: "Räkneordning och prioriteringsregler", fromGrade: 6,
  gens: {
    E: [
      (r) => { const a = r.int(2, 20), b = r.int(2, 9), c = r.int(2, 9); return calc("berakna", `Beräkna ${a} + ${b} · ${c}.`, fr(a + b * c), { expr: `${a}+${b}*${c}`, solution: [`Multiplikation först: ${b} · ${c} = ${b * c}`, `${a} + ${b * c} = ${a + b * c}`] }); },
      (r) => { const [a, b, c, d] = until(() => { const a = r.int(3, 9), b = r.int(3, 9), c = r.int(2, 6), d = r.int(2, 6); return a * b > c * d && [a, b, c, d]; }); return calc("berakna", `Beräkna ${a} · ${b} ${MINUS} ${c} · ${d}.`, fr(a * b - c * d), { expr: `${a}*${b}-${c}*${d}`, solution: [`${a * b} ${MINUS} ${c * d} = ${a * b - c * d}`] }); },
      (r) => { const c = r.int(2, 9), k = r.int(2, 9), a = r.int(2, 30); return calc("berakna", `Beräkna ${a} + ${c * k} / ${c}.`, fr(a + k), { expr: `${a}+${c * k}/${c}`, solution: [`Division först: ${c * k} / ${c} = ${k}`, `${a} + ${k} = ${a + k}`] }); },
      (r) => { const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9); return calc("berakna", `Beräkna (${a} + ${b}) · ${c}.`, fr((a + b) * c), { expr: `(${a}+${b})*${c}`, solution: [`Parentesen först: ${a} + ${b} = ${a + b}`, `${a + b} · ${c} = ${(a + b) * c}`] }); },
    ],
    C: [
      (r) => { const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9), e = r.int(2, 6), k = r.int(1, Math.floor((a * (b + c) - 1) / 1)), kk = Math.min(k, 9), v = a * (b + c) - kk; return calc("berakna", `Beräkna ${a} · (${b} + ${c}) ${MINUS} ${e * kk} / ${e}.`, fr(v), { expr: `${a}*(${b}+${c})-${e * kk}/${e}`, solution: [`${a} · ${b + c} ${MINUS} ${kk}`, `= ${a * (b + c)} ${MINUS} ${kk} = ${v}`] }); },
      (r, g) => {
        if (g >= 7) { const a = r.int(2, 30), b = r.int(2, 5), c = r.int(2, 5), d = r.int(1, 9); return calc("berakna", `Beräkna ${a} + ${b} · ${c}^2 ${MINUS} ${d}.`, fr(a + b * c * c - d), { expr: `${a}+${b}*${c}^2-${d}`, solution: [`Potensen först: ${c}^2 = ${c * c}`, `${a} + ${b * c * c} ${MINUS} ${d} = ${a + b * c * c - d}`] }); }
        const c = r.int(2, 6), k = r.int(2, 9), a = r.int(1, c * k - 1), d = r.int(2, 6), e = r.int(2, 6); return calc("berakna", `Beräkna (${a} + ${c * k - a}) / ${c} + ${d} · ${e}.`, fr(k + d * e), { expr: `(${a}+${c * k - a})/${c}+${d}*${e}`, solution: [`${c * k} / ${c} + ${d * e}`, `= ${k} + ${d * e} = ${k + d * e}`] });
      },
      (r) => { const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9); return { type: "omvant", text: `Sätt ut en parentes så att likheten stämmer:   ${a} + ${b} · ${c} = ${(a + b) * c}`, answer: `(${a} + ${b}) · ${c} = ${(a + b) * c}`, answerType: "expression", solution: [`Utan parentes blir det ${a + b * c}.`] }; },
      (r) => { const [a, b, c, d] = until(() => { const a = r.int(12, 60), b = r.int(2, 6), c = r.int(1, 5), d = r.int(2, 5); return a - b * (c + d) > 0 && [a, b, c, d]; }); const v = a - b * (c + d) + b; return calc("berakna", `Beräkna ${a} ${MINUS} ${b} · (${c} + ${d}) + ${b}.`, fr(v), { expr: `${a}-${b}*(${c}+${d})+${b}`, solution: [`${a} ${MINUS} ${b} · ${c + d} + ${b}`, `= ${a} ${MINUS} ${b * (c + d)} + ${b} = ${v}`] }); },
    ],
    A: [
      (r) => { const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9), nm = r.pick(NAMES); return reason("felanalys", `${nm} räknar ${a} + ${b} · ${c} och får ${(a + b) * c}. Vilket fel har ${nm} gjort? Vad är rätt svar, och hur skulle uttrycket se ut om ${nm}s svar vore rätt?`, `${nm} har räknat från vänster till höger. Multiplikation går före addition: ${a} + ${b * c} = ${a + b * c}. Svaret ${(a + b) * c} hör till uttrycket (${a} + ${b}) · ${c}.`); },
      (r) => { const [a, b, c, d] = until(() => { const a = r.int(2, 9), b = r.int(2, 9), c = r.int(3, 9), d = r.int(1, c - 1); return b > 1 && [a, b, c, d]; }); const v0 = a + b * c - d, v1 = (a + b) * c - d, v2 = a + b * (c - d); return reason("flera-losningar", `I uttrycket ${a} + ${b} · ${c} ${MINUS} ${d} får du sätta in ett par parenteser var du vill. Vilket är det största och vilket är det minsta värde du kan få? Visa hur du har undersökt det.`, `Utan parentes: ${v0}. Störst: (${a} + ${b}) · ${c} ${MINUS} ${d} = ${v1}. Minst: ${a} + ${b} · (${c} ${MINUS} ${d}) = ${v2}.`); },
      (r) => { const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 6), d = r.int(1, 9), T = (a + b) * c - d; return reason("konstruera", `Använd talen ${a}, ${b}, ${c} och ${d} exakt en gång var, tillsammans med räknesätt och parenteser, och skriv ett uttryck med värdet ${T}. Kan du hitta fler uttryck med andra värden mellan 0 och 10?`, `Till exempel (${a} + ${b}) · ${c} ${MINUS} ${d} = ${T}. Den andra delen har många lösningar och bedöms efter hur räkneordningen används.`); },
    ],
    Extra: [],
  },
};

const negativa: Subtopic = {
  id: "aritmetik-negativa", area: "aritmetik", name: "Negativa tal", fromGrade: 6,
  gens: {
    E: [
      (r) => { const a = r.int(1, 12), b = a + r.int(1, 12); return calc("berakna", `Beräkna ${a} ${MINUS} ${b}.`, fr(a - b), { expr: `${a}-${b}`, solution: [`Gå ${b} steg åt vänster från ${a} på tallinjen: ${int(a - b)}`] }); },
      (r) => { const a = r.int(1, 15), b = r.int(1, 20); return calc("berakna", `Beräkna ${ng(-a)} + ${b}.`, fr(b - a), { expr: `-${a}+${b}`, solution: [`Gå ${b} steg åt höger från ${int(-a)}: ${int(b - a)}`] }); },
      (r, g) => {
        const a = r.int(2, 12), b = r.int(2, 9);
        if (g >= 7 && r.bool()) return calc("berakna", `Beräkna ${ng(-a)} · ${b}.`, fr(-a * b), { expr: `(-${a})*${b}`, solution: [`Negativt gånger positivt blir negativt: ${int(-a * b)}`] });
        if (g >= 7) return calc("berakna", `Beräkna ${a} ${MINUS} ${ng(-b)}.`, fr(a + b), { expr: `${a}-(-${b})`, solution: [`Att subtrahera ett negativt tal är samma sak som att addera: ${a} + ${b} = ${a + b}`] });
        return calc("berakna", `Beräkna ${ng(-a)} ${MINUS} ${b}.`, fr(-a - b), { expr: `-${a}-${b}`, solution: [`Gå ${b} steg åt vänster från ${int(-a)}: ${int(-a - b)}`] });
      },
    ],
    C: [
      (r, g) => {
        const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 15);
        if (g >= 7) return r.bool()
          ? calc("berakna", `Beräkna ${ng(-a)} · ${ng(-b)} ${MINUS} ${c}.`, fr(a * b - c), { expr: `(-${a})*(-${b})-${c}`, solution: [`Negativt gånger negativt blir positivt: ${a * b}`, `${a * b} ${MINUS} ${c} = ${int(a * b - c)}`] })
          : calc("berakna", `Beräkna ${ng(-c)} ${MINUS} ${ng(-a)} · ${b}.`, fr(-c + a * b), { expr: `-${c}-(-${a})*${b}`, solution: [`Multiplikation först: ${ng(-a)} · ${b} = ${int(-a * b)}`, `${int(-c)} ${MINUS} ${ng(-a * b)} = ${int(-c)} + ${a * b} = ${int(a * b - c)}`] });
        return calc("berakna", `Beräkna ${int(-a)} + ${b} ${MINUS} ${c}.`, fr(-a + b - c), { expr: `-${a}+${b}-${c}`, solution: [`${int(-a)} + ${b} = ${int(b - a)}`, `${int(b - a)} ${MINUS} ${c} = ${int(b - a - c)}`] });
      },
      (r) => { const t0 = r.int(2, 12), up = r.int(3, 15), down = r.int(up + 1, up + 12), city = r.pick(["Kiruna", "Umeå", "Östersund", "Luleå", "Falun"]); return calc("textuppgift", `En morgon är det ${int(-t0)}${NB}°C i ${city}. Under dagen stiger temperaturen ${up} grader, och till natten sjunker den ${down} grader. Vilken temperatur är det då?`, fr(-t0 + up - down), { answer: `${int(-t0 + up - down)}${NB}°C`, expr: `-${t0}+${up}-${down}`, solution: [`${int(-t0)} + ${up} = ${int(up - t0)}`, `${int(up - t0)} ${MINUS} ${down} = ${int(up - t0 - down)}`] }); },
      (r, g) => { const a = r.int(2, 9), k = r.int(2, 9); return g >= 7 ? calc("berakna", `Beräkna ${ng(-a * k)} / ${ng(-a)} + ${ng(-k - 3)}.`, fr(-3), { expr: `(-${a * k})/(-${a})+(-${k + 3})`, solution: [`Negativt delat med negativt blir positivt: ${k}`, `${k} + ${ng(-k - 3)} = ${int(-3)}`] }) : { type: "begrepp", text: `Skriv talen i storleksordning med det minsta först:   ${[-a - k, k - 1, -a, 0, -1].map(int).join(",   ")}`, answer: [-a - k, k - 1, -a, 0, -1].sort((x, y) => x - y).map(int).join(" < "), answerType: "expression" as const, solution: ["Ju längre till vänster på tallinjen, desto mindre är talet."] }; },
    ],
    A: [
      (r, g) => {
        const a = r.int(2, 9), b = r.int(a + 1, 12);
        if (g >= 7) return { type: "omvant", text: `Två heltal har summan ${int(-(a + b))} och produkten ${a * b}. Vilka är talen? Förklara hur du kan veta att båda talen måste vara negativa.`, answer: `${int(-a)} och ${int(-b)}. Produkten är positiv, så talen har samma tecken, och eftersom summan är negativ måste båda vara negativa.`, acceptable: [`-${a} och -${b}`] };
        return reason("flera-losningar", `Ge tre olika par av heltal där det första talet minus det andra är ${int(-a)}. Minst ett av paren ska innehålla ett negativt tal. Beskriv vad alla sådana par har gemensamt.`, `Till exempel 0 ${MINUS} ${a}, ${b} ${MINUS} ${a + b} och ${int(-b)} ${MINUS} ${ng(a - b)}. Det andra talet är alltid ${a} större än det första.`);
      },
      (r) => { const a = r.int(3, 12), b = r.int(2, 9), nm = r.pick(NAMES); return reason("felanalys", `${nm} räknar ${int(-a)} ${MINUS} ${b} och får ${int(-(a - b))}. Förklara med hjälp av tallinjen eller en termometer vad som är fel och ange rätt svar.`, `Man startar på ${int(-a)} och går ${b} steg åt vänster (det blir kallare), och hamnar på ${int(-a - b)}. ${nm} har i stället gått åt höger, mot noll.`); },
      (r) => { const a = r.int(3, 15), b = r.int(2, 9); return reason("generalisera", `Påstående: «När man subtraherar blir svaret alltid mindre än talet man började med.» Undersök ${a} ${MINUS} ${b} och ${a} ${MINUS} ${ng(-b)}. När stämmer påståendet och när stämmer det inte?`, `${a} ${MINUS} ${b} = ${int(a - b)} (mindre), men ${a} ${MINUS} ${ng(-b)} = ${a + b} (större). Påståendet stämmer när man subtraherar ett positivt tal. Subtraherar man ett negativt tal blir svaret större, och subtraherar man 0 ändras ingenting.`); },
    ],
    Extra: [],
  },
};

const decimaltal: Subtopic = {
  id: "aritmetik-decimaltal", area: "aritmetik", name: "Decimaltal och avrundning", fromGrade: 6,
  gens: {
    E: [
      (r) => { const a = fr(r.int(11, 99), 10), b = fr(r.int(101, 999), 100), plus = r.bool(), [x, y] = plus || cmp(a, b) > 0 ? [a, b] : [b, a], v = plus ? add(x, y) : sub(x, y); return calc("berakna", `Beräkna ${dec(x)} ${plus ? "+" : MINUS} ${dec(y)}.`, v, { answer: dec(v), expr: `${X(x)}${plus ? "+" : "-"}${X(y)}`, solution: [`Ställ upp med decimaltecknen under varandra: ${dec(v)}`] }); },
      (r) => { const a = fr(r.int(101, 9999), 100), k = r.pick([10, 100, 1000]), m = r.bool(), v = m ? mul(a, fr(k)) : div(a, fr(k)); return calc("berakna", `Beräkna ${dec(a)} ${m ? "·" : "/"} ${int(k)}.`, v, { answer: dec(v), expr: `${X(a)}${m ? "*" : "/"}${k}`, solution: [`Siffrorna flyttas ${String(k).length - 1} steg åt ${m ? "vänster" : "höger"}: ${dec(v)}`] }); },
      (r) => { const places = r.int(0, 2), a = until(() => { const n = r.int(1001, 99999); return n % 10 !== 5 && n % 10 !== 0 && fr(n, 1000); }), p = 10 ** places, v = fr(Math.round((a.n / a.d) * p), p); return calc("berakna", `Avrunda ${dec(a)} till ${["heltal", "en decimal", "två decimaler"][places]}.`, v, { answer: dec(v, places), exactForm: true, solution: [`Titta på siffran efter den sista som ska vara kvar: ${dec(v, places)}`] }); },
    ],
    C: [
      (r) => { const a = fr(r.int(2, 9), 10), b = fr(r.int(2, 99), r.pick([10, 100])), v = mul(a, b); return calc("berakna", `Beräkna ${dec(a)} · ${dec(b)}.`, v, { answer: dec(v), expr: `${X(a)}*${X(b)}`, solution: [`${a.n * (10 / a.d)} · ${b.n} = ${a.n * (10 / a.d) * b.n}, och faktorerna har tillsammans ${1 + String(b.d).length - 1} decimaler.`, `= ${dec(v)}`] }); },
      (r) => { const d = fr(r.int(2, 9), r.pick([10, 100])), k = r.int(2, 12), n = mul(d, fr(k)); return calc("berakna", `Beräkna ${dec(n)} / ${dec(d)}.`, fr(k), { expr: `${X(n)}/${X(d)}`, solution: [`Förläng med ${d.d >= 10 ? int(10 ** (String(d.d).length - 1)) : 10}: ${dec(mul(n, fr(d.d)))} / ${dec(mul(d, fr(d.d)))} = ${k}`] }); },
      (r) => { const a = fr(r.int(11, 98), 10), b = add(a, fr(1, 10)), v = div(add(a, b), fr(2)); return calc("begrepp", `Vilket tal ligger mitt emellan ${dec(a)} och ${dec(b)}?`, v, { answer: dec(v), expr: `(${X(a)}+${X(b)})/2`, solution: [`${dec(a)} = ${dec(a, 2)} och ${dec(b)} = ${dec(b, 2)}. Mitt emellan ligger ${dec(v)}.`] }); },
    ],
    A: [
      (r) => { const a = r.int(2, 8), b = r.int(11, 99), nm = r.pick(NAMES), x = fr(a, 10), y = fr(b, 100); const big = cmp(x, y) > 0; return reason("felanalys", `${nm} säger: «0,${b} är större än 0,${a}, eftersom ${b} är större än ${a}.» Granska resonemanget. Vilket tal är störst?`, `Resonemanget håller inte: man måste jämföra tiondelar med tiondelar. 0,${a} = 0,${a}0, så man jämför ${a}0 hundradelar med ${b} hundradelar. ${big ? `0,${a}` : `0,${b}`} är störst${big ? "" : ", men inte av den anledning som anges"}.`); },
      (r) => { const v = fr(r.int(11, 98), 10), lo = sub(v, fr(5, 100)), hi = add(v, fr(5, 100)); return reason("generalisera", `Ett tal avrundas till ${dec(v)} med en decimal. Ge tre olika tal med två decimaler som det kan ha varit. Vilket är det minsta möjliga talet, och finns det något största?`, `Till exempel ${dec(sub(v, fr(3, 100)), 2)}, ${dec(add(v, fr(1, 100)), 2)} och ${dec(add(v, fr(4, 100)), 2)}. Det minsta är ${dec(lo, 2)}. Det finns inget största: talet måste vara mindre än ${dec(hi, 2)}, men kan ligga hur nära som helst (${dec(sub(hi, fr(1, 1000)), 3)}, ${dec(sub(hi, fr(1, 10000)), 4)}, …).`); },
      (r) => { const k = r.int(4, 30), d = fr(r.pick([2, 4, 5, 8]), 10); return reason("generalisera", `Beräkna ${k} · ${dec(d)} och ${k} / ${dec(d)}. Vilket svar är större än ${k} och vilket är mindre? Förklara varför det blir så varje gång man räknar med ett tal mellan 0 och 1.`, `${k} · ${dec(d)} = ${dec(mul(fr(k), d))} (mindre) och ${k} / ${dec(d)} = ${dec(div(fr(k), d))} (större). Att multiplicera med ett tal mindre än 1 är att ta en del av talet. Att dividera är att se hur många gånger ${dec(d)} ryms, och det ryms fler än en gång i varje hel.`); },
    ],
    Extra: [],
  },
};

const delbarhet: Subtopic = {
  id: "aritmetik-delbarhet", area: "aritmetik", name: "Delbarhet, primtal och faktorer", fromGrade: 6,
  gens: {
    E: [
      (r) => { const d = r.pick([2, 3, 5, 9, 10, 4, 6]), nums = until(() => { const s = new Set<number>(); while (s.size < 5) s.add(r.int(21, 399)); const a = [...s]; const hits = a.filter((n) => n % d === 0).length; return hits >= 1 && hits <= 4 && a; }); return { type: "begrepp", text: `Vilka av talen ${nums.map(int).join(", ")} är delbara med ${d}?`, answer: nums.filter((n) => n % d === 0).map(int).join(", "), solution: [d === 3 || d === 9 ? `Ett tal är delbart med ${d} om siffersumman är det.` : d === 6 ? "Ett tal är delbart med 6 om det är jämnt och siffersumman är delbar med 3." : d === 4 ? "Ett tal är delbart med 4 om de två sista siffrorna bildar ett tal som är delbart med 4." : `Titta på sista siffran.`] }; },
      (r) => { const n = until(() => { const n = r.int(12, 120), f = primeFactors(n); return f.length >= 2 && f.length <= 5 && Math.max(...f) <= 13 && n; }); return { type: "berakna", text: `Dela upp ${n} i primfaktorer.`, answer: primeFactors(n).join(" · "), answerType: "expression", expr: `${primeFactors(n).join("*")}`, value: fr(n), exactForm: true }; },
      (r) => { const lo = r.int(10, 80), hi = lo + 10, ps: number[] = []; for (let n = lo; n <= hi; n++) if (primeFactors(n).length === 1) ps.push(n); return { type: "begrepp", text: `Vilka primtal finns från ${lo} till ${hi}?`, answer: ps.length ? ps.join(", ") : "Det finns inga primtal i intervallet." }; },
    ],
    C: [
      (r) => { const [a, b] = until(() => { const g = r.int(2, 12), a = g * r.int(2, 9), b = g * r.int(2, 9); return a !== b && gcd(a, b) > 1 && a % b !== 0 && b % a !== 0 && [a, b]; }); return calc("berakna", `Bestäm den största gemensamma delaren till ${a} och ${b}.`, fr(gcd(a, b)), { solution: [`${a} = ${primeFactors(a).join(" · ")} och ${b} = ${primeFactors(b).join(" · ")}`, `Gemensamma faktorer ger ${gcd(a, b)}.`] }); },
      (r) => { const [a, b] = until(() => { const a = r.int(4, 18), b = r.int(4, 18); return a !== b && a % b !== 0 && b % a !== 0 && [a, b]; }); return calc("berakna", `Bestäm den minsta gemensamma multipeln till ${a} och ${b}.`, fr(lcm(a, b)), { solution: [`Multiplar av ${Math.max(a, b)}: ${[1, 2, 3, 4].map((k) => k * Math.max(a, b)).join(", ")}, …`, `Den första som också är delbar med ${Math.min(a, b)} är ${lcm(a, b)}.`] }); },
      (r) => { const d = r.pick([3, 9]), a = r.int(1, 9), c = r.int(0, 9), ds: number[] = []; for (let x = 0; x <= 9; x++) if ((a + x + c) % d === 0) ds.push(x); return ds.length ? { type: "flera-losningar", text: `Vilken siffra kan stå i rutan för att talet ${a}□${c} ska bli delbart med ${d}? Ange alla möjligheter.`, answer: ds.join(", "), solution: [`Siffersumman ${a} + □ + ${c} ska vara delbar med ${d}.`] } : { type: "begrepp", text: `Är talet ${a}${c}${a} delbart med 3? Motivera.`, answer: `${(2 * a + c) % 3 === 0 ? "Ja" : "Nej"}, siffersumman är ${2 * a + c}.` }; },
      (r) => { const [a, b] = until(() => { const a = r.pick([4, 6, 8, 9, 10, 12, 15]), b = r.pick([6, 8, 9, 10, 12, 15, 20]); return a < b && b % a !== 0 && [a, b]; }); const [x, y] = r.pick([["Buss A", "buss B"], ["Fyren i norr", "fyren i söder"], ["Den röda lampan", "den blå lampan"]]); return calc("textuppgift", `${x} ${x.startsWith("Buss") ? "går" : "blinkar"} var ${a}:e minut och ${y} var ${b}:e minut. Klockan tolv ${x.startsWith("Buss") ? "går" : "blinkar"} de samtidigt. Efter hur många minuter händer det nästa gång?`, fr(lcm(a, b)), { answer: `${lcm(a, b)} minuter`, solution: [`Minsta gemensamma multipel till ${a} och ${b} är ${lcm(a, b)}.`] }); },
    ],
    A: [
      (r) => { const [a, b] = r.pick([[6, 4], [6, 9], [4, 10], [6, 10], [8, 12], [9, 12], [6, 15], [10, 15], [4, 14], [9, 15]]), L = lcm(a, b); return reason("felanalys", `Ett tal är delbart både med ${a} och med ${b}. Måste talet då vara delbart med ${a * b}? Motivera, och ange det största tal som talet säkert är delbart med.`, `Nej. ${L} är delbart med både ${a} och ${b} men inte med ${a * b}. Eftersom ${a} och ${b} har den gemensamma faktorn ${gcd(a, b)} kan man bara vara säker på delbarhet med den minsta gemensamma multipeln, ${L}.`); },
      (r) => { const n = until(() => { const n = r.int(123, 987); return digitSum(n) % 3 === 0 && n % 10 !== 0 && n; }), [h, t, u] = String(n).split("").map(Number); return reason("bevis", `Talet ${n} är delbart med 3, och det är också siffersumman ${h} + ${t} + ${u} = ${h + t + u}. Förklara varför ett tresiffrigt tal alltid är delbart med 3 när siffersumman är det. Ledtråd: skriv talet som 100a + 10b + c.`, `100a + 10b + c = (99a + 9b) + (a + b + c). Den första delen, 99a + 9b = 3(33a + 3b), är alltid delbar med 3. Hela talet är därför delbart med 3 precis när siffersumman a + b + c är det.`); },
      (r) => { const p = r.pick([2, 3, 5, 7]), q = until(() => { const q = r.pick([3, 5, 7, 11, 13]); return q !== p && q; }), n = p * p * q, divs: number[] = []; for (let d = 1; d <= n; d++) if (n % d === 0) divs.push(d); return reason("konstruera", `Talet ${n} har exakt ${divs.length} delare. Ange alla. Ge sedan ett annat tal som också har exakt ${divs.length} delare och förklara hur du hittade det.`, `Delarna är ${divs.join(", ")}. ${n} = ${p} · ${p} · ${q}. Alla tal av formen p · p · q (två olika primtal) har 6 delare, till exempel ${p === 2 && q === 3 ? "18 = 3 · 3 · 2" : "12 = 2 · 2 · 3"}. Även p^5, som 32, har 6 delare.`); },
    ],
    Extra: [],
  },
};

const potenser: Subtopic = {
  id: "aritmetik-potenser", area: "aritmetik", name: "Potenser", fromGrade: 7,
  gens: {
    E: [
      (r) => { const [b, e] = until(() => { const b = r.int(2, 10), e = r.int(2, 5); return b ** e <= 1000 && [b, e]; }); return calc("berakna", `Beräkna ${b}^${e}.`, fr(b ** e), { expr: `${b}^${e}`, solution: [`${Array(e).fill(b).join(" · ")} = ${int(b ** e)}`] }); },
      (r) => { const b = r.int(2, 12), e = r.int(3, 6); return { type: "begrepp", text: `Skriv ${Array(e).fill(b).join(" · ")} som en potens.`, answer: `${b}^${e}`, answerType: "expression", value: fr(b ** e), expr: `${b}^${e}`, exactForm: true }; },
      (r) => { const a = r.int(2, 5), b = r.int(2, 4), c = r.int(2, 6); return calc("berakna", `Beräkna ${a}^${b} + ${c}^2.`, fr(a ** b + c * c), { expr: `${a}^${b}+${c}^2`, solution: [`${a ** b} + ${c * c} = ${a ** b + c * c}`] }); },
    ],
    C: [
      (r) => { const b = r.int(2, 9), m = r.int(2, 9), n = r.int(2, 9); return { type: "berakna", text: `Skriv ${b}^${m} · ${b}^${n} som en enda potens.`, answer: `${b}^{${m + n}}`, answerType: "expression", solution: [`Samma bas: exponenterna adderas, ${m} + ${n} = ${m + n}.`] }; },
      (r) => { const b = r.int(2, 9), n = r.int(2, 8), m = n + r.int(2, 8); return { type: "berakna", text: `Skriv {${b}^${m}/${b}^${n}} som en enda potens.`, answer: `${b}^{${m - n}}`, answerType: "expression", solution: [`Samma bas: exponenterna subtraheras, ${m} ${MINUS} ${n} = ${m - n}.`] }; },
      (r, g) => {
        if (g >= 8 && r.bool()) { const b = r.int(2, 9), m = r.int(2, 6), n = r.int(2, 6); return { type: "berakna", text: `Skriv (${b}^${m})^${n} som en enda potens.`, answer: `${b}^{${m * n}}`, answerType: "expression" as const, solution: [`Potens av en potens: exponenterna multipliceras, ${m} · ${n} = ${m * n}.`] }; }
        const b = r.int(2, 5), e = r.int(3, 6), v = b ** e; return calc("omvant", `Vilket tal ska stå i rutan?   ${b}^□ = ${int(v)}`, fr(e), { solution: [`${Array(e).fill(b).join(" · ")} = ${int(v)}`] });
      },
    ],
    A: [
      (r) => { const [a, ka, b, kb, x, y] = r.pick([[2, 3, 3, 2, 8, 9], [2, 5, 5, 2, 32, 25], [3, 3, 5, 2, 27, 25], [2, 7, 5, 3, 128, 125], [2, 4, 3, 3, 16, 27], [3, 2, 2, 3, 9, 8]]), k = r.int(5, 20), big = x > y ? `${a}^{${ka * k}}` : `${b}^{${kb * k}}`; return reason("problemlosning", `Vilket tal är störst, ${a}^{${ka * k}} eller ${b}^{${kb * k}}? Avgör utan räknare och motivera.`, `${big} är störst. Skriv båda med exponenten ${k}: ${a}^{${ka * k}} = (${a}^${ka})^{${k}} = ${x}^{${k}} och ${b}^{${kb * k}} = (${b}^${kb})^{${k}} = ${y}^{${k}}. Samma exponent, så den större basen ger det större talet.`); },
      (r) => { const b = r.pick([2, 3, 7, 8]), n = r.int(18, 99), cyc = [1, 2, 3, 4].map((e) => (b ** e) % 10), last = cyc[(n - 1) % 4]; return calc("generalisera", `Vilken är den sista siffran i talet ${b}^{${n}}? Undersök först ${b}^1, ${b}^2, ${b}^3, … och beskriv mönstret.`, fr(last), { solution: [`Sista siffrorna upprepas med perioden 4: ${cyc.join(", ")}, ${cyc[0]}, …`, `${n} = 4 · ${Math.floor(n / 4)} + ${n % 4}, så sista siffran är densamma som för ${b}^${n % 4 === 0 ? 4 : n % 4}: ${last}.`] }); },
      (r) => { const b = r.int(2, 5), m = r.int(2, 5), n = r.int(2, 5), nm = r.pick(NAMES); return reason("felanalys", `${nm} skriver ${b}^${m} · ${b}^${n} = ${b * b}^{${m + n}}. Förklara vad som är fel genom att skriva ut vad potenserna betyder, och ange rätt svar.`, `${b}^${m} · ${b}^${n} betyder ${m} + ${n} = ${m + n} faktorer som alla är ${b}, alltså ${b}^{${m + n}}. Basen ändras inte, det är bara antalet faktorer som läggs ihop.`); },
    ],
    Extra: [],
  },
};

const tiopotenser: Subtopic = {
  id: "aritmetik-tiopotenser", area: "aritmetik", name: "Tiopotenser och grundpotensform", fromGrade: 8,
  gens: {
    E: [
      (r) => { const m = r.int(2, 9), e = r.int(2, 7); return calc("berakna", `Skriv ${m} · 10^${e} utan tiopotens.`, fr(m * 10 ** e), { expr: `${m}*10^${e}`, solution: [`10^${e} är en etta följd av ${e} nollor.`] }); },
      (r) => { const m = mant(r), e = r.int(3, 8), v = mul(m, tenPow(e)); return { type: "berakna", text: `Skriv ${dec(v)} i grundpotensform.`, answer: sci(m, e), answerType: "expression", value: v, expr: `${X(m)}*10^${e}`, exactForm: true, solution: [`Flytta decimaltecknet ${e} steg så att talet framför hamnar mellan 1 och 10.`] }; },
    ],
    C: [
      (r) => { const m = mant(r), e = -r.int(2, 6), v = mul(m, tenPow(e)); return { type: "berakna", text: `Skriv ${dec(v)} i grundpotensform.`, answer: sci(m, e), answerType: "expression", value: v, expr: `${X(m)}*10^(${e})`, exactForm: true, solution: [`Decimaltecknet flyttas ${-e} steg åt höger, så exponenten blir ${int(e)}.`] }; },
      (r) => { const [a, b] = until(() => { const a = r.int(2, 9), b = r.int(2, 9); return a * b >= 10 && a * b % 10 !== 0 && [a, b]; }); const m = r.int(2, 6), n = r.int(2, 6), v = mul(fr(a * b), tenPow(m + n)); return { type: "berakna", text: `Beräkna (${a} · 10^${m}) · (${b} · 10^${n}). Svara i grundpotensform.`, answer: sci(fr(a * b, 10), m + n + 1), answerType: "expression", value: v, expr: `${a}*10^${m}*${b}*10^${n}`, exactForm: true, solution: [`${a} · ${b} · 10^{${m + n}} = ${a * b} · 10^{${m + n}}`, `= ${sci(fr(a * b, 10), m + n + 1)}`] }; },
      (r) => { const speed = 3, e = 5, [unit, secs, se] = r.pick<[string, number, number]>([["en minut", 6, 1], ["en timme", 36, 2], ["ett dygn", 864, 2]]); const v = mul(fr(speed * secs), tenPow(e + se)); const mm = String(speed * secs); const m = fr(Number(mm), 10 ** (mm.length - 1)); return { type: "textuppgift", text: `Ljuset färdas ungefär 3 · 10^5 km på en sekund. Hur långt hinner det på ${unit}? Svara i grundpotensform.`, answer: `${sci(m, e + se + mm.length - 1)} km`, value: v, expr: `3*10^5*${secs}*10^${se}`, exactForm: true, solution: [`${unit[0].toUpperCase()}${unit.slice(1)} är ${int(secs * 10 ** se)} sekunder.`, `3 · 10^5 · ${int(secs * 10 ** se)} = ${sci(m, e + se + mm.length - 1)} km`] }; },
    ],
    A: [
      (r) => { const e = r.int(3, 9), a = fr(r.int(91, 99), 10), b = fr(r.int(11, 19), 10); return reason("felanalys", `Vilket tal är störst, ${sci(a, e)} eller ${sci(b, e + 1)}? Förklara varför det inte räcker att jämföra talen som står framför tiopotenserna.`, `${sci(b, e + 1)} är störst. Tiopotensen avgör storleksordningen: ${sci(b, e + 1)} = ${dec(mul(b, fr(10)))} · 10^{${e}}, och ${dec(mul(b, fr(10)))} är större än ${dec(a)}.`); },
      (r) => { const k = r.int(12, 98), e = r.int(2, 6), nm = r.pick(NAMES), m = fr(k, 10); return reason("felanalys", `${nm} skriver ett tal som ${k} · 10^${e} och säger att det är grundpotensform. Vad är fel? Skriv talet i grundpotensform och förklara varför exponenten ändras.`, `I grundpotensform ska talet framför tiopotensen vara minst 1 och mindre än 10. ${k} · 10^${e} = ${sci(m, e + 1)}. När talet framför görs 10 gånger mindre måste tiopotensen bli 10 gånger större för att värdet ska vara detsamma.`); },
      (r) => { const a = r.int(2, 9), e = r.int(3, 8), d = r.int(2, 4); return reason("generalisera", `Hur många gånger större är ${a} · 10^{${e + d}} än ${a} · 10^${e}? Ge ett eget exempel på två tal i grundpotensform där det ena är ${int(10 ** d * 5)} gånger så stort som det andra.`, `${int(10 ** d)} gånger, eftersom 10^{${e + d}} / 10^${e} = 10^${d}. Exempel: 2 · 10^3 och 1 · 10^{${3 + d + 1}} (kvoten är ${int(10 ** (d + 1) / 2)}).`); },
    ],
    Extra: [],
  },
};

const extra: Gen[] = [
  (r) => { const [a, b] = until(() => { const a = r.int(1, 8), b = r.int(a + 1, 9); return [a, b]; }); return calc("problemlosning", `Siffersumman i ett tvåsiffrigt tal är ${a + b}. Om siffrorna byter plats blir talet ${9 * (b - a)} större. Vilket är talet?`, fr(10 * a + b), { solution: [`Kalla siffrorna a och b: a + b = ${a + b}, och (10b + a) ${MINUS} (10a + b) = 9(b ${MINUS} a) = ${9 * (b - a)} ger b ${MINUS} a = ${b - a}.`, `a = ${a} och b = ${b}.`] }); },
  (r) => { const n = r.int(12, 60), z = Math.floor(n / 5) + Math.floor(n / 25); return calc("problemlosning", `Produkten 1 · 2 · 3 · … · ${n} är ett mycket stort tal. Hur många nollor slutar talet med? Motivera.`, fr(z), { solution: [`Varje nolla på slutet kommer från en faktor 10 = 2 · 5, och det finns gott om tvåor. Räkna därför faktorerna 5.`, `Tal delbara med 5: ${Math.floor(n / 5)}${n >= 25 ? `, och tal delbara med 25 ger en extra femma: ${Math.floor(n / 25)}` : ""}. Totalt ${z}.`] }); },
  (r) => { const [a, b] = r.pick([[2, 3], [2, 5], [3, 5], [3, 4], [4, 6], [2, 7], [3, 7], [4, 10], [6, 9]]), N = r.pick([100, 150, 200, 300, 500]), L = lcm(a, b), v = Math.floor(N / a) + Math.floor(N / b) - Math.floor(N / L); return calc("problemlosning", `Hur många av heltalen från 1 till ${N} är delbara med ${a} eller ${b} (eller båda)?`, fr(v), { solution: [`Delbara med ${a}: ${Math.floor(N / a)}. Delbara med ${b}: ${Math.floor(N / b)}.`, `Tal delbara med båda (alltså med ${L}) har räknats två gånger: ${Math.floor(N / L)}.`, `${Math.floor(N / a)} + ${Math.floor(N / b)} ${MINUS} ${Math.floor(N / L)} = ${v}`] }); },
  (r) => { const ds = r.pick([[2, 3, 4], [3, 4, 5], [2, 3, 5], [4, 5, 6], [3, 5, 7], [2, 5, 7], [4, 6, 9], [3, 4, 7]]), rest = r.int(1, ds[0] - 1), L = ds.reduce((m, d) => lcm(m, d), 1); return calc("problemlosning", `Vilket är det minsta tal större än ${rest} som ger resten ${rest} vid division med vart och ett av talen ${ds.join(", ")}?`, fr(L + rest), { solution: [`Talet minus ${rest} ska vara delbart med ${ds.join(", ")}.`, `Minsta gemensamma multipel är ${L}, så talet är ${L} + ${rest} = ${L + rest}.`] }); },
  (r) => { const n = r.int(20, 99), k = r.int(3, 9); return reason("problemlosning", `Utan räknare: vilket är störst, ${n} · ${n + k} eller ${n + 1} · ${n + k - 1}? Förklara hur du kan veta det utan att räkna ut produkterna, och pröva om din idé gäller för andra tal.`, `${n + 1} · ${n + k - 1} är störst. (${n} + 1)(${n + k} ${MINUS} 1) = ${n} · ${n + k} + ${n + k} ${MINUS} ${n} ${MINUS} 1 = ${n} · ${n + k} + ${k - 1}. När summan är densamma blir produkten större ju närmare varandra faktorerna ligger.`); },
  (r) => { const a = r.int(2, 9), e = r.int(15, 60), cyc2 = [2, 4, 8, 6], cyc3 = [3, 9, 7, 1], v = (cyc2[(e - 1) % 4] + cyc3[(e - 1) % 4]) % 10; void a; return calc("generalisera", `Vilken är den sista siffran i summan 2^{${e}} + 3^{${e}}?`, fr(v), { solution: [`Sista siffran i potenser av 2 upprepas: 2, 4, 8, 6. För potenser av 3: 3, 9, 7, 1.`, `Exponenten ${e} ger sista siffrorna ${cyc2[(e - 1) % 4]} och ${cyc3[(e - 1) % 4]}, så summan slutar på ${v}.`] }); },
];

export const ARITMETIK: Subtopic[] = [prioritet, negativa, decimaltal, delbarhet, potenser, tiopotenser].map((s) => ({ ...s, gens: { ...s.gens, Extra: extra } }));
