/** Uppgiftsfabriken – Bråk. Every generator returns a Draft; exact fractions throughout. */
import { F, FM, M, NAMES, X, add, calc, cmp, div, eq, fr, gcd, int, lcm, mul, raw, reason, sub, until, type Draft, type Frac, type Gen, type Rng, type Subtopic } from "./core";

const DENS = [2, 3, 4, 5, 6, 8, 9, 10, 12];
const prop = (r: Rng, dens: number[] = DENS): Frac => until(() => { const d = r.pick(dens), n = r.int(1, d - 1); return gcd(n, d) === 1 && fr(n, d); });
const mixedNum = (r: Rng, dens: number[] = [2, 3, 4, 5, 6, 8]): Frac => { const p = prop(r, dens); return fr(r.int(1, 4) * p.d + p.n, p.d); };
const toDen = (f: Frac, L: number) => raw(f.n * (L / f.d), L);

const forkorta: Subtopic = {
  id: "brak-forkorta", area: "brak", name: "Förkorta, förlänga och jämföra", fromGrade: 6,
  gens: {
    E: [
      (r, g) => { const b = prop(r), k = r.int(2, g >= 8 ? 9 : 6); return calc("berakna", `Förkorta ${raw(b.n * k, b.d * k)} så långt som möjligt.`, b, { exactForm: true, expr: `${b.n * k}/${b.d * k}`, solution: [`Dela täljare och nämnare med ${k}.`, `${raw(b.n * k, b.d * k)} = ${F(b)}`], hints: ["Sök ett tal som både täljaren och nämnaren är delbara med."] }); },
      (r) => { const b = prop(r, [2, 3, 4, 5, 6, 7, 8]), k = r.int(2, 6); return calc("berakna", `Förläng ${F(b)} med ${k}.`, b, { answer: raw(b.n * k, b.d * k), exactForm: true, expr: `${b.n}/${b.d}`, solution: [`Multiplicera täljare och nämnare med ${k}.`, `${F(b)} = ${raw(b.n * k, b.d * k)}`] }); },
    ],
    C: [
      (r) => { const b = prop(r, [2, 3, 4, 5, 6, 8]), k = r.int(3, 9), top = r.bool(); return calc("begrepp", `Vilket tal ska stå i rutan?   ${F(b)} = ${top ? raw("□", b.d * k) : raw(b.n * k, "□")}`, fr(top ? b.n * k : b.d * k), { expr: top ? `${b.n}/${b.d}*${b.d * k}` : `${b.n * k}/(${b.n}/${b.d})`, solution: [`Bråket är förlängt med ${k}.`, `${F(b)} = ${raw(b.n * k, b.d * k)}`] }); },
      (r) => {
        const [a, b] = until(() => { const a = prop(r), b = prop(r); return a.d !== b.d && !eq(a, b) && [a, b]; });
        const L = lcm(a.d, b.d), big = cmp(a, b) > 0 ? a : b;
        return calc("begrepp", `Vilket bråk är störst, ${F(a)} eller ${F(b)}? Visa med gemensam nämnare.`, big, { exactForm: true, solution: [`Gemensam nämnare ${L}: ${F(a)} = ${toDen(a, L)} och ${F(b)} = ${toDen(b, L)}.`, `${F(big)} är störst.`] });
      },
      (r) => {
        const fs = until(() => { const fs = [prop(r, [2, 3, 4, 6, 12]), prop(r, [2, 3, 4, 6, 12]), prop(r, [3, 4, 6, 12])]; return fs.every((f, i) => fs.every((h, j) => i === j || !eq(f, h))) && fs; });
        const sorted = [...fs].sort(cmp), L = fs.reduce((m, f) => lcm(m, f.d), 1);
        return { type: "begrepp", text: `Skriv bråken i storleksordning med det minsta först:   ${fs.map(F).join(",   ")}`, answer: sorted.map(F).join(" < "), answerType: "expression", solution: [`Med nämnaren ${L}: ${fs.map((f) => `${F(f)} = ${toDen(f, L)}`).join(",  ")}.`] };
      },
    ],
    A: [
      (r) => { const b = prop(r, [2, 3, 4, 5, 6, 7]), m = r.pick([20, 30, 40, 50, 60]); const ks = [1, 2, 3].map((i) => Math.floor(m / b.d) + i); return reason("flera-losningar", `Ge tre olika bråk som är lika med ${F(b)} och har en nämnare som är större än ${m}. Förklara hur du vet att de är lika stora.`, `Till exempel ${ks.map((k) => raw(b.n * k, b.d * k)).join(", ")}. Alla fås genom att förlänga ${F(b)}, och då ändras inte värdet.`); },
      (r) => { const [n, d, a, b] = r.pick([[16, 64, 1, 4], [19, 95, 1, 5], [26, 65, 2, 5], [49, 98, 1, 2]]); const nm = r.pick(NAMES); return reason("felanalys", `${nm} förkortar ${raw(n, d)} genom att stryka siffran ${String(n)[1]} i både täljaren och nämnaren och får ${raw(a, b)}. Svaret råkar bli rätt, men metoden är fel. Visa med ett eget exempel att metoden inte fungerar och förklara hur man förkortar på rätt sätt.`, `Metoden stryker siffror, inte faktorer. Med samma metod skulle ${raw(12, 24)} bli ${raw(1, 4)}, men ${raw(12, 24)} = ${raw(1, 2)}. Rätt metod är att dela täljare och nämnare med samma tal: här ger division med ${n / a} att ${raw(n, d)} = ${raw(a, b)}.`); },
      (r) => {
        const [a, b] = until(() => { const a = prop(r, [3, 4, 5, 6, 7]), b = prop(r, [8, 9, 10, 11, 12]); return b.n > a.n && !eq(a, b) && [a, b]; });
        const nm = r.pick(NAMES), L = lcm(a.d, b.d), bBig = cmp(b, a) > 0;
        return reason("felanalys", `${nm} säger: «${F(b)} är större än ${F(a)}, eftersom både täljaren och nämnaren är större.» Granska resonemanget. Vilket bråk är störst?`, `Resonemanget håller inte – man måste jämföra bråkens värden, till exempel med gemensam nämnare ${L}: ${F(a)} = ${toDen(a, L)} och ${F(b)} = ${toDen(b, L)}. Alltså är ${F(bBig ? b : a)} störst.${bBig ? " Slutsatsen råkar stämma här, men inte av den anledningen." : ""}`);
      },
      (r) => until(() => {
        const a = prop(r, [2, 3, 4, 5, 6]), b = prop(r, [2, 3, 4, 5, 6]);
        if (cmp(a, b) >= 0) return null;
        const N = lcm(a.d, b.d) * r.pick([2, 3, 4]), lo = a.n * (N / a.d), hi = b.n * (N / b.d);
        if (hi - lo < 2 || hi - lo > 6) return null;
        const all: string[] = []; for (let k = lo + 1; k < hi; k++) all.push(raw(k, N));
        return { type: "omvant", text: `Hitta ett bråk som ligger mellan ${F(a)} och ${F(b)} och har nämnaren ${N}. Finns det fler än ett? Ange i så fall alla.`, answer: all.join(", "), solution: [`Förläng till nämnaren ${N}: ${F(a)} = ${raw(lo, N)} och ${F(b)} = ${raw(hi, N)}.`, `Täljaren ska ligga mellan ${lo} och ${hi}.`] } as Draft;
      }),
    ],
    Extra: [],
  },
};

const blandad: Subtopic = {
  id: "brak-blandad", area: "brak", name: "Blandad form och bråkform", fromGrade: 6,
  gens: {
    E: [
      (r) => { const f = mixedNum(r, [2, 3, 4, 5, 6, 7, 8, 9]), w = Math.floor(f.n / f.d), rem = f.n % f.d; return calc("berakna", `Skriv ${F(f)} i blandad form.`, f, { answer: M(f), exactForm: true, expr: `${f.n}/${f.d}`, solution: [`${f.n} / ${f.d} = ${w} rest ${rem}`, `${F(f)} = ${M(f)}`] }); },
      (r) => { const f = mixedNum(r, [2, 3, 4, 5, 6, 7, 8, 9]), w = Math.floor(f.n / f.d), rem = f.n % f.d; return calc("berakna", `Skriv ${M(f)} i bråkform.`, f, { exactForm: true, expr: `${w}+${rem}/${f.d}`, solution: [`${w} hela är ${raw(w * f.d, f.d)}.`, `${raw(w * f.d, f.d)} + ${raw(rem, f.d)} = ${F(f)}`] }); },
    ],
    C: [
      (r) => {
        const plus = r.bool();
        const [a, b] = until(() => { const a = mixedNum(r), b = mixedNum(r); return a.d !== b.d && (plus || cmp(sub(a, b), fr(1)) > 0) && [a, b]; });
        const v = plus ? add(a, b) : sub(a, b), L = lcm(a.d, b.d);
        return calc("berakna", `Beräkna ${M(a)} ${plus ? "+" : "−"} ${M(b)}. Svara i blandad form.`, v, { answer: M(v), expr: `${X(a)}${plus ? "+" : "-"}${X(b)}`, solution: [`Bråkform med nämnaren ${L}: ${toDen(a, L)} ${plus ? "+" : "−"} ${toDen(b, L)} = ${raw(v.n * (L / v.d), L)}`, `= ${M(v)}`] });
      },
      (r) => { const f = mixedNum(r, [3, 4, 5, 6, 7, 8, 9]), w = Math.floor(f.n / f.d); return { type: "begrepp", text: `Mellan vilka två heltal som följer på varandra ligger ${F(f)}?`, answer: `Mellan ${w} och ${w + 1}`, acceptable: [`${w} och ${w + 1}`], solution: [`${F(f)} = ${M(f)}`] }; },
    ],
    A: [
      (r) => {
        const d = r.pick([4, 6, 8, 10, 12]);
        const [x, y] = until(() => { const x = fr(r.int(d + 1, 5 * d), d), y = fr(r.int(d + 1, 4 * d), d); return cmp(x, y) > 0 && x.d > 1 && y.d > 1 && [x, y]; });
        const S = add(x, y), D = sub(x, y);
        return { type: "omvant", text: `Två tal har summan ${M(S)} och differensen ${M(D)}. Vilka är talen? Svara i blandad form.`, answer: `${M(x)} och ${M(y)}`, solution: [`Det större talet är hälften av summan plus differensen: (${M(S)} + ${M(D)}) / 2 = ${M(x)}.`, `Det mindre talet är ${M(S)} − ${M(x)} = ${M(y)}.`] };
      },
      (r) => { const p = prop(r, [3, 4, 5, 6, 7, 8]), w = r.int(2, 6), f = fr(w * p.d + p.n, p.d), nm = r.pick(NAMES); return reason("felanalys", `${nm} påstår: «${M(f)} betyder samma sak som ${w} · ${F(p)}.» Förklara vad som är fel och skriv båda talen i bråkform.`, `${M(f)} betyder ${w} + ${F(p)} = ${F(f)}, medan ${w} · ${F(p)} = ${F(mul(fr(w), p))}. Talen är alltså inte lika.`); },
      (r) => { const a = r.int(2, 7), w = r.int(1, 5), D = a * (a + 1); return reason("konstruera", `Ge två tal i blandad form som båda ligger mellan ${w} och ${w + 1}, har olika nämnare och vars differens är exakt ${raw(1, D)}. Visa att ditt exempel stämmer.`, `Till exempel {${w} 1/${a}} − {${w} 1/${a + 1}} = ${raw(a + 1, D)} − ${raw(a, D)} = ${raw(1, D)}.`); },
    ],
    Extra: [],
  },
};

const addsub: Subtopic = {
  id: "brak-addsub", area: "brak", name: "Addition och subtraktion", fromGrade: 6,
  gens: {
    E: [
      (r) => { const d = r.pick([5, 7, 8, 9, 10, 11, 12]), plus = r.bool(); const a = r.int(1, d - 2), b = plus ? r.int(1, d - 1 - a) : r.int(a + 1, d - 1); const [p, q] = plus ? [a, b] : [b, a]; const v = fr(plus ? p + q : p - q, d); return calc("berakna", `Beräkna ${raw(p, d)} ${plus ? "+" : "−"} ${raw(q, d)}.`, v, { expr: `${p}/${d}${plus ? "+" : "-"}${q}/${d}`, solution: [`Samma nämnare: ${plus ? p + q : p - q} ${d}-delar.`, `= ${F(v)}`] }); },
      (r) => {
        const d1 = r.pick([2, 3, 4, 5]), k = r.pick([2, 3]), d2 = d1 * k, plus = r.bool();
        const [a, b] = until(() => { const a = r.int(1, d1 - 1), b = r.int(1, d2 - 1); return gcd(a, d1) === 1 && gcd(b, d2) === 1 && (plus || a * k > b) && [a, b]; });
        const v = fr(plus ? a * k + b : a * k - b, d2);
        return calc("berakna", `Beräkna ${raw(a, d1)} ${plus ? "+" : "−"} ${raw(b, d2)}.`, v, { answer: FM(v), expr: `${a}/${d1}${plus ? "+" : "-"}${b}/${d2}`, solution: [`Förläng ${raw(a, d1)} med ${k}: ${raw(a * k, d2)}.`, `${raw(a * k, d2)} ${plus ? "+" : "−"} ${raw(b, d2)} = ${FM(v)}`] });
      },
    ],
    C: [
      (r) => {
        const plus = r.bool();
        const [a, b] = until(() => { const a = prop(r, [3, 4, 5, 6, 8]), b = prop(r, [3, 4, 5, 6, 7, 9, 10]); return a.d % b.d !== 0 && b.d % a.d !== 0 && (plus || cmp(a, b) > 0) && [a, b]; });
        const v = plus ? add(a, b) : sub(a, b), L = lcm(a.d, b.d);
        return calc("berakna", `Beräkna ${F(a)} ${plus ? "+" : "−"} ${F(b)}. Svara i enklaste form.`, v, { answer: FM(v), expr: `${X(a)}${plus ? "+" : "-"}${X(b)}`, solution: [`Gemensam nämnare ${L}: ${toDen(a, L)} ${plus ? "+" : "−"} ${toDen(b, L)} = ${raw(v.n * (L / v.d), L)}`, `= ${FM(v)}`] });
      },
      (r) => {
        const [a, b, c] = until(() => { const a = prop(r, [2, 3, 4, 6]), b = prop(r, [3, 4, 6, 12]), c = prop(r, [2, 3, 4, 6, 12]); return a.d !== b.d && b.d !== c.d && !eq(a, c) && !eq(b, c) && cmp(add(a, b), c) > 0 && [a, b, c]; });
        const v = sub(add(a, b), c);
        return calc("berakna", `Beräkna ${F(a)} + ${F(b)} − ${F(c)}. Svara i enklaste form.`, v, { answer: FM(v), expr: `${X(a)}+${X(b)}-${X(c)}`, solution: [`Gemensam nämnare 12: ${toDen(a, 12)} + ${toDen(b, 12)} − ${toDen(c, 12)} = ${raw(v.n * (12 / v.d), 12)}`, `= ${FM(v)}`] });
      },
      (r) => {
        const [a, b] = until(() => { const a = prop(r, [3, 4, 5, 6, 8]), b = prop(r, [3, 4, 5, 6, 8]); return a.d !== b.d && cmp(add(a, b), fr(1)) < 0 && [a, b]; });
        const [n1, n2] = r.shuffle(NAMES), thing = r.pick(["en pizza", "en tårta", "en chokladkaka", "en paj"]), v = sub(fr(1), add(a, b));
        return calc("textuppgift", `${n1} åt ${F(a)} av ${thing} och ${n2} åt ${F(b)} av den. Hur stor del är kvar?`, v, { expr: `1-${X(a)}-${X(b)}`, solution: [`Tillsammans åt de ${F(a)} + ${F(b)} = ${F(add(a, b))}.`, `Kvar: 1 − ${F(add(a, b))} = ${F(v)}`] });
      },
    ],
    A: [
      (r) => {
        const a = r.int(2, 8), b = r.int(a + 1, 10), v = add(fr(1, a), fr(1, b)), sols: string[] = [];
        for (let x = 2; x <= 400; x++) { const rest = sub(v, fr(1, x)); if (rest.n === 1 && rest.d > x) sols.push(`${raw(1, x)} + ${raw(1, rest.d)}`); }
        return { type: "flera-losningar", text: `Skriv ${F(v)} som en summa av två olika stambråk (bråk med täljaren 1). Finns det fler än ett sätt?`, answer: sols.join("  eller  "), hints: ["Pröva med det största stambråket som är mindre än talet."] };
      },
      (r) => {
        const [a, b] = until(() => { const a = prop(r, [2, 3, 4, 5]), b = prop(r, [3, 4, 5, 6, 7]); return a.d !== b.d && !eq(a, b) && [a, b]; });
        const nm = r.pick(NAMES), big = cmp(a, b) > 0 ? a : b, L = lcm(a.d, b.d), v = add(a, b);
        return reason("felanalys", `${nm} räknar så här: ${F(a)} + ${F(b)} = ${raw(a.n + b.n, a.d + b.d)}. Förklara vad ${nm} har gjort för fel, visa med en rimlighetsbedömning att svaret inte kan stämma och räkna sedan rätt.`, `${nm} har adderat täljarna för sig och nämnarna för sig. Svaret ${raw(a.n + b.n, a.d + b.d)} är mindre än ${F(big)}, men summan av två positiva tal måste vara större än båda termerna. Rätt: ${toDen(a, L)} + ${toDen(b, L)} = ${FM(v)}.`);
      },
      (r) => {
        const [b, d] = r.pick([[4, 6], [3, 4], [2, 5], [3, 6], [4, 10], [6, 8], [2, 3], [3, 5], [2, 7]]);
        const S = add(fr(r.int(1, b + 2), b), fr(r.int(1, d + 3), d)), sols: string[] = [];
        for (let x = 1; x < 200; x++) { const y = mul(sub(S, fr(x, b)), fr(d)); if (y.n <= 0) break; if (y.d === 1) sols.push(`${raw(x, b)} + ${raw(y.n, d)}`); }
        return { type: "flera-losningar", text: `Vilka positiva heltal kan stå i rutorna?   {□/${b}} + {□/${d}} = ${F(S)}   Hitta alla lösningar.`, answer: sols.join(",   ") };
      },
    ],
    Extra: [],
  },
};

const multdiv: Subtopic = {
  id: "brak-multdiv", area: "brak", name: "Multiplikation och division", fromGrade: 7,
  gens: {
    E: [
      (r) => { const a = prop(r, [3, 4, 5, 6, 7, 8, 9]), k = r.int(2, 6), v = mul(fr(k), a); return calc("berakna", `Beräkna ${k} · ${F(a)}.`, v, { answer: FM(v), expr: `${k}*${X(a)}`, solution: [`${k} · ${F(a)} = ${raw(k * a.n, a.d)}`, `= ${FM(v)}`] }); },
      (r) => { const a = prop(r, [2, 3, 4, 5, 6, 7]), b = prop(r, [2, 3, 4, 5, 7, 8]), v = mul(a, b); return calc("berakna", `Beräkna ${F(a)} · ${F(b)}.`, v, { expr: `${X(a)}*${X(b)}`, solution: [`Täljare gånger täljare och nämnare gånger nämnare: ${raw(a.n * b.n, a.d * b.d)}`, `= ${F(v)}`] }); },
    ],
    C: [
      (r) => { const a = prop(r, [2, 3, 4, 5, 6, 8]), b = prop(r, [2, 3, 4, 5, 6, 7, 9]), v = div(a, b); return calc("berakna", `Beräkna ${F(a)} / ${F(b)}. Svara i enklaste form.`, v, { answer: FM(v), expr: `${X(a)}/${X(b)}`, solution: [`Multiplicera med det inverterade talet: ${F(a)} · ${F(fr(b.d, b.n))}`, `= ${FM(v)}`] }); },
      (r) => { const a = mixedNum(r, [2, 3, 4, 5]), b = prop(r, [2, 3, 4, 5, 6, 7]), v = mul(a, b); return calc("berakna", `Beräkna ${M(a)} · ${F(b)}. Svara i enklaste form.`, v, { answer: FM(v), expr: `${X(a)}*${X(b)}`, solution: [`Skriv i bråkform: ${F(a)} · ${F(b)} = ${raw(a.n * b.n, a.d * b.d)}`, `= ${FM(v)}`] }); },
      (r) => { const gl = fr(...r.pick([[1, 4], [1, 5], [1, 8], [3, 10], [2, 5], [3, 20], [1, 10], [3, 8]]) as [number, number]), n = r.int(4, 12), vol = mul(gl, fr(n)), what = r.pick(["saft", "juice", "lemonad", "smoothie"]); return calc("textuppgift", `En kanna innehåller ${M(vol)} liter ${what}. Hur många glas som rymmer ${F(gl)} liter räcker det till?`, fr(n), { expr: `${X(vol)}/${X(gl)}`, solution: [`${M(vol)} / ${F(gl)} = ${F(vol)} · ${F(fr(gl.d, gl.n))} = ${n}`] }); },
    ],
    A: [
      (r) => { const t = prop(r, [5, 7, 8, 9]), t2 = mul(t, fr(2)), t3 = mul(t, fr(3, 2)); return reason("konstruera", `Ge två olika par av bråk vars produkt är ${F(t)}. Inget av bråken får vara lika med 1. Visa att dina exempel stämmer.`, `Till exempel ${raw(1, 2)} · ${F(t2)} och ${raw(2, 3)} · ${F(t3)}. Båda produkterna förkortas till ${F(t)}.`); },
      (r) => { const a = prop(r, [2, 3, 4, 5, 6]), b = prop(r, [2, 3, 4, 5, 7]), p = mul(a, b), q = div(a, b); return reason("generalisera", `Vilket är störst, ${F(a)} · ${F(b)} eller ${F(a)} / ${F(b)}? Avgör först utan att räkna och motivera. Kontrollera sedan med en beräkning.`, `Kvoten är störst. Att multiplicera med ett tal mindre än 1 ger ett mindre resultat, medan division med ett tal mindre än 1 ger ett större. Kontroll: ${F(a)} · ${F(b)} = ${F(p)} och ${F(a)} / ${F(b)} = ${FM(q)}.`); },
      (r) => { const k = r.int(4, 15), d = r.int(2, 6), nm = r.pick(NAMES); return reason("generalisera", `${nm} säger: «När man dividerar blir svaret alltid mindre än talet man började med.» Undersök ${k} / ${raw(1, d)} och ${k} / ${d}. Förklara när kvoten blir större än talet man började med.`, `${k} / ${raw(1, d)} = ${k * d} och ${k} / ${d} = ${FM(fr(k, d))}. Kvoten blir större än talet man började med när man dividerar ett positivt tal med ett tal mellan 0 och 1, eftersom det ryms fler än en sådan del i varje hel.`); },
    ],
    Extra: [],
  },
};

const delav: Subtopic = {
  id: "brak-delav", area: "brak", name: "Bråkdel av ett antal", fromGrade: 6,
  gens: {
    E: [
      (r) => { const d = r.int(2, 9), k = r.int(2, 12); return calc("berakna", `Beräkna ${raw(1, d)} av ${d * k}.`, fr(k), { expr: `1/${d}*${d * k}`, solution: [`${d * k} / ${d} = ${k}`] }); },
      (r) => { const a = until(() => { const a = prop(r, [3, 4, 5, 6, 7, 8, 10]); return a.n > 1 && a; }), k = r.int(2, 12); return calc("berakna", `Beräkna ${F(a)} av ${a.d * k}.`, fr(a.n * k), { expr: `${X(a)}*${a.d * k}`, solution: [`${raw(1, a.d)} av ${a.d * k} är ${k}.`, `${a.n} · ${k} = ${a.n * k}`] }); },
    ],
    C: [
      (r) => { const a = until(() => { const a = prop(r, [3, 4, 5, 6, 7, 8, 9]); return a.n > 1 && a; }), k = r.int(3, 15); return calc("omvant", `${F(a)} av ett tal är ${a.n * k}. Vilket är talet?`, fr(a.d * k), { expr: `${a.n}/${a.d}*x = ${a.n * k}`, solution: [`${raw(1, a.d)} av talet är ${a.n * k} / ${a.n} = ${k}.`, `Hela talet är ${a.d} · ${k} = ${a.d * k}.`] }); },
      (r, g) => { const a = prop(r, [3, 4, 5, 6, 7]), b = prop(r, [2, 3, 4, 5]), total = a.d * b.d * r.int(1, 3), v = total * a.n / a.d * b.n / b.d; return calc("textuppgift", `I årskurs ${g} går ${total} elever. ${F(a)} av dem spelar ett instrument. ${F(b)} av dem som spelar ett instrument spelar gitarr. Hur många elever spelar gitarr?`, fr(v), { expr: `${total}*${X(a)}*${X(b)}`, solution: [`${F(a)} av ${total} är ${total * a.n / a.d}.`, `${F(b)} av ${total * a.n / a.d} är ${v}.`] }); },
    ],
    A: [
      (r) => {
        const a = prop(r, [3, 4, 5, 6, 8]), b = prop(r, [2, 3, 4, 5]), T = a.d * b.d * r.int(2, 6), R = T * (a.d - a.n) / a.d, left = R * (b.d - b.n) / b.d, nm = r.pick(NAMES);
        return { type: "omvant", text: `${nm} har läst ${F(a)} av en bok och har då ${R} sidor kvar. Sedan läser ${nm} ${F(b)} av de sidor som är kvar. Hur många sidor har boken, och hur många sidor återstår nu?`, answer: `Boken har ${T} sidor och ${left} sidor återstår.`, solution: [`${R} sidor motsvarar ${F(fr(a.d - a.n, a.d))} av boken, så ${raw(1, a.d)} är ${R / (a.d - a.n)} sidor och hela boken ${T} sidor.`, `${F(b)} av ${R} är ${R - left}, så ${R} − ${R - left} = ${left} sidor återstår.`] };
      },
      (r) => { const [a, b] = until(() => { const a = prop(r, [3, 4, 5, 6]), b = prop(r, [2, 3, 4, 5, 7]); return !eq(a, b) && [a, b]; }); const N = a.d * b.d * 2, nm = r.pick(NAMES); return reason("bevis", `${nm} påstår att ${F(a)} av ${F(b)} av ett tal alltid är lika mycket som ${F(b)} av ${F(a)} av samma tal. Pröva med talet ${N} och förklara sedan varför det gäller för alla tal.`, `Båda ger ${a.n * b.n * 2}. Att ta en bråkdel av något är att multiplicera, och ${F(a)} · ${F(b)} = ${F(b)} · ${F(a)} = ${F(mul(a, b))} eftersom ordningen inte spelar någon roll vid multiplikation.`); },
      (r) => { const b = r.pick([5, 7, 8, 9, 10, 11]), a = until(() => { const a = r.int(1, Math.ceil(b / 2) - 1); return gcd(a, b) === 1 && a; }), k = r.int(2, 6), diff = (b - 2 * a) * k; return calc("problemlosning", `I en påse finns röda och blå kulor. ${raw(a, b)} av kulorna är röda. Det finns ${diff} fler blå än röda kulor. Hur många kulor finns det i påsen?`, fr(b * k), { expr: `(1-${a}/${b})*x-${a}/${b}*x = ${diff}`, solution: [`De blå är ${raw(b - a, b)} av kulorna, så skillnaden är ${raw(b - 2 * a, b)} av alla kulor.`, `${raw(1, b)} av kulorna är ${k}, så det finns ${b} · ${k} = ${b * k} kulor.`] }); },
    ],
    Extra: [],
  },
};

const extra: Gen[] = [
  (r) => {
    const t = fr(...r.pick([[4, 5], [5, 6], [7, 8], [3, 4], [11, 12], [9, 10], [2, 3], [7, 12], [5, 8], [13, 20], [7, 10], [5, 9]]) as [number, number]);
    const sol = until(() => { for (let x = 2; x <= 12; x++) for (let y = x + 1; y <= 60; y++) { const rest = sub(sub(t, fr(1, x)), fr(1, y)); if (rest.n === 1 && rest.d > y) return [x, y, rest.d]; } return null; });
    return reason("problemlosning", `De gamla egyptierna skrev bråk som summor av olika stambråk (bråk med täljaren 1). Skriv ${F(t)} som en summa av tre olika stambråk.`, `Till exempel ${sol.map((x) => raw(1, x)).join(" + ")}.`, { hints: ["Börja med det största stambråket som får plats och se vad som återstår."] });
  },
  (r) => { const n = r.int(5, 15); return calc("generalisera", `Beräkna summan   {1/1·2} + {1/2·3} + {1/3·4} + … + {1/${n}·${n + 1}}   och förklara din metod.`, fr(n, n + 1), { expr: Array.from({ length: n }, (_, i) => `1/(${i + 1}*${i + 2})`).join("+"), solution: ["Varje term kan skrivas som en differens: {1/k(k+1)} = {1/k} − {1/k+1}.", `Alla termer utom den första och den sista tar ut varandra: 1 − ${raw(1, n + 1)} = ${raw(n, n + 1)}.`], hints: ["Jämför {1/2·3} med {1/2} − {1/3}."] }); },
  (r) => {
    const [a, b] = until(() => { const a = r.int(2, 10), b = r.int(a + 1, 15); return (a * b * 60) % (a + b) === 0 && [a, b]; });
    const v = fr(a * b, a + b), mins = (a * b * 60) / (a + b), h = Math.floor(mins / 60), m = mins % 60;
    return calc("problemlosning", `En kran fyller en tank på ${a} timmar. En annan kran fyller samma tank på ${b} timmar. Hur lång tid tar det att fylla tanken om båda kranarna är öppna samtidigt?`, v, { answer: `${h ? `${h} h` : ""}${h && m ? " " : ""}${m ? `${m} min` : ""}${v.d === 1 ? "" : ` (${M(v)} timmar)`}`, expr: `x/${a}+x/${b} = 1`, solution: [`På en timme fyller kranarna ${raw(1, a)} + ${raw(1, b)} = ${F(add(fr(1, a), fr(1, b)))} av tanken.`, `Tiden blir 1 / ${F(add(fr(1, a), fr(1, b)))} = ${M(v)} timmar.`] });
  },
  (r) => {
    const [a, b, k, t] = until(() => { const t = prop(r, [2, 3, 4, 5]), m = r.int(3, 9), k = r.int(1, 8), a = t.n * m - k, b = t.d * m - k; return a >= 1 && [a, b, k, t] as [number, number, number, Frac]; });
    return calc("problemlosning", `Vilket tal ska adderas till både täljaren och nämnaren i ${raw(a, b)} för att bråket ska bli lika med ${F(t)}?`, fr(k), { expr: `(${a}+x)/(${b}+x) = ${t.n}/${t.d}`, solution: [`{x + ${a}/x + ${b}} = ${F(t)} ger ${t.d}(${a} + x) = ${t.n}(${b} + x).`, `x = ${k}, eftersom ${raw(a + k, b + k)} = ${F(t)}.`] });
  },
  (r) => {
    const a = prop(r, [3, 4, 5]), b = prop(r, [2, 3, 4, 5]), T = a.d * b.d * r.int(1, 6) * 10, rest = T * (a.d - a.n) / a.d * (b.d - b.n) / b.d;
    return calc("problemlosning", `Tre vänner delar på en summa pengar. Den första får ${F(a)} av summan. Den andra får ${F(b)} av det som då är kvar. Den tredje får resten, ${int(rest)} kr. Hur stor var summan?`, fr(T), { answer: `${int(T)} kr`, expr: `x*(1-${X(a)})*(1-${X(b)}) = ${rest}`, solution: [`Den tredje får ${F(sub(fr(1), b))} av det som var kvar efter den första, alltså ${F(mul(sub(fr(1), a), sub(fr(1), b)))} av summan.`, `Summan är ${int(rest)} / ${F(mul(sub(fr(1), a), sub(fr(1), b)))} = ${int(T)} kr.`] });
  },
  (r) => { const n = r.int(3, 30); return reason("generalisera", `Vilket bråk är störst, ${raw(n, n + 1)} eller ${raw(n + 1, n + 2)}? Gäller samma sak för alla bråk av formen {n/n+1} och {n+1/n+2}? Motivera.`, `${raw(n + 1, n + 2)} är störst. Bråket {n/n+1} saknar {1/n+1} upp till 1. Ju större n är, desto mindre bit saknas, så bråken växer hela tiden och närmar sig 1.`); },
];

export const BRAK: Subtopic[] = [forkorta, blandad, addsub, multdiv, delav].map((s) => ({ ...s, gens: { ...s.gens, Extra: extra } }));
