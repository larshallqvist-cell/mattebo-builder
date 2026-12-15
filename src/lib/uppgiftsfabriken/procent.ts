/** Uppgiftsfabriken – Procent. Percent values are kept as exact fractions. */
import { F, M, NAMES, NB, X, add, approx, calc, cmp, dec, div, eq, fr, int, kr, mul, pct, powF, raw, reason, roundTo, sub, terminating, until, type Frac, type Gen, type Subtopic } from "./core";

const ae = (f: Frac) => (eq(roundTo(f, 2), f) ? "=" : "≈");
const ITEMS = ["jacka", "cykel", "väska", "tröja", "mobil", "spelkonsol", "ryggsäck", "klocka"];

const andel: Subtopic = {
  id: "procent-former", area: "procent", name: "Bråk, decimalform och procent", fromGrade: 6,
  gens: {
    E: [
      (r) => { const f = fr(...r.pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10], [1, 20], [3, 20], [7, 20], [1, 25], [1, 50], [9, 20], [3, 25]]) as [number, number]), v = mul(f, fr(100)); return calc("berakna", `Skriv ${F(f)} i procentform.`, v, { answer: pct(v), expr: `${f.n}/${f.d}*100`, solution: [`${F(f)} = ${raw(v.n, 100)} = ${pct(v)}`] }); },
      (r, g) => {
        const p = g >= 7 && r.bool(0.3) ? fr(r.int(1, 199) * 5, 10) : fr(r.int(1, 99));
        return r.bool()
          ? calc("berakna", `Skriv ${dec(div(p, fr(100)))} i procentform.`, p, { answer: pct(p), expr: `${X(div(p, fr(100)))}*100`, solution: [`Multiplicera med 100: ${pct(p)}`] })
          : calc("berakna", `Skriv ${pct(p)} i decimalform.`, div(p, fr(100)), { answer: dec(div(p, fr(100))), expr: `${X(p)}/100`, solution: [`Procent betyder hundradelar: ${dec(div(p, fr(100)))}`] });
      },
      (r) => { const p = r.pick([5, 15, 35, 45, 55, 65, 85, 12, 24, 36, 48, 8, 4, 28, 64, 16]), f = fr(p, 100); return calc("berakna", `Skriv ${pct(p)} som ett bråk i enklaste form.`, f, { exactForm: true, expr: `${p}/100`, solution: [`${pct(p)} = ${raw(p, 100)} = ${F(f)}`] }); },
    ],
    C: [
      (r) => { const f = fr(...r.pick([[1, 8], [3, 8], [5, 8], [7, 8], [1, 40], [3, 40], [7, 40], [9, 40], [3, 16], [1, 16], [5, 16], [7, 25], [13, 25], [17, 50], [9, 200], [3, 200], [11, 40], [13, 40]]) as [number, number]), v = mul(f, fr(100)); return calc("berakna", `Skriv ${F(f)} i procentform.`, v, { answer: pct(v), expr: `${f.n}/${f.d}*100`, solution: [`${f.n} / ${f.d} = ${dec(f)}`, `= ${pct(v)}`] }); },
      (r) => {
        const f = fr(...r.pick([[3, 5], [5, 8], [2, 3], [3, 4], [7, 10], [4, 7], [5, 9], [1, 3], [3, 8], [2, 5], [4, 9], [5, 6], [1, 6]]) as [number, number]);
        const base = Math.round((f.n * 100) / f.d);
        const [d, p] = until(() => { const d = fr(base + r.int(-3, 3), 100), p = fr(base + r.int(-3, 3), 100); return !eq(d, p) && !eq(d, f) && !eq(p, f) && [d, p]; });
        const items = r.shuffle([{ v: f, s: F(f) }, { v: d, s: dec(d) }, { v: p, s: pct(mul(p, fr(100))) }]);
        const big = [...items].sort((a, b) => cmp(b.v, a.v))[0];
        return { type: "begrepp", text: `Vilket tal är störst:   ${items.map((i) => i.s).join(",   ")}?  Motivera.`, answer: big.s, value: big.v, exactForm: true, solution: [`I procentform: ${F(f)} ${terminating(f) ? "=" : "≈"} ${approx(mul(f, fr(100)), 1)}${NB}%,  ${dec(d)} = ${pct(mul(d, fr(100)))},  ${pct(mul(p, fr(100)))}.`] };
      },
      (r) => { const T = r.pick([20, 25, 40, 50, 80]), k = r.int(2, T - 3), v = fr(k * 100, T), [what, who] = r.pick([["har glasögon", "elever"], ["cyklar till skolan", "elever"], ["har ett husdjur", "elever"], ["spelar handboll", "ungdomar"]]); return calc("textuppgift", `I en grupp med ${T} ${who} är det ${k} som ${what}. Hur många procent av gruppen är det?`, v, { answer: pct(v), expr: `${k}/${T}*100`, solution: [`${raw(k, T)} = ${dec(fr(k, T))} = ${pct(v)}`] }); },
    ],
    A: [
      (r) => { const [p, n, d] = r.pick([[30, 1, 3], [65, 2, 3], [14, 1, 7], [16, 1, 6], [11, 1, 9], [80, 5, 6], [42, 3, 7], [28, 2, 7], [55, 5, 9], [70, 5, 7], [44, 4, 9], [85, 6, 7]]); const f = fr(n, d), lo = fr(p, 100), m = div(add(lo, f), fr(2)); return reason("konstruera", `Ge ett bråk som är större än ${pct(p)} men mindre än ${F(f)}. Förklara hur du vet att ditt bråk ligger däremellan.`, `Till exempel ${F(m)}, som ligger mitt emellan ${F(lo)} och ${F(f)}. Kontrollera genom att skriva alla tre med gemensam nämnare eller i decimalform (${F(f)} ≈ ${approx(f, 3)}).`); },
      (r) => { const p = fr(...r.pick([[1, 2], [1, 4], [1, 5], [1, 10], [3, 4], [2, 5]]) as [number, number]), nm = r.pick(NAMES), ctx = r.pick(["av eleverna", "av priset", "av befolkningen", "av sträckan"]); return reason("felanalys", `${nm} säger att ${dec(p)}${NB}% ${ctx} är samma sak som ${F(p)} ${ctx}. Förklara vad som är fel och skriv ${dec(p)}${NB}% både i decimalform och som bråk.`, `${dec(p)}${NB}% betyder ${dec(p)} hundradelar, inte ${F(p)} av det hela. ${dec(p)}${NB}% = ${dec(div(p, fr(100)))} = ${F(div(p, fr(100)))}. ${F(p)} är i stället ${pct(mul(p, fr(100)))}.`); },
      (r) => { const f = fr(...r.pick([[1, 3], [2, 3], [1, 6], [5, 6], [1, 9], [2, 9], [4, 9], [1, 7], [1, 12], [5, 12]]) as [number, number]), v = mul(f, fr(100)); return reason("generalisera", `Skriv ${F(f)} i procentform, exakt. Förklara varför svaret inte går att skriva exakt med ett ändligt antal decimaler, och ge ett exempel på ett bråk med en nämnare större än 10 som går att skriva exakt.`, `${F(f)} = ${M(v)}${NB}% (≈ ${approx(v, 1)}${NB}%). Divisionen går aldrig jämnt ut eftersom nämnaren ${f.d} innehåller en annan primfaktor än 2 och 5. Till exempel ${raw(3, 20)} = 15${NB}% går att skriva exakt.`); },
    ],
    Extra: [],
  },
};

const delen: Subtopic = {
  id: "procent-delen", area: "procent", name: "Beräkna delen", fromGrade: 6,
  gens: {
    E: [
      (r) => { const p = r.pick([10, 25, 50, 20, 1]), T = p === 1 ? r.int(1, 20) * 100 : r.int(1, 40) * 20, v = fr(p * T, 100); return calc("berakna", `Beräkna ${pct(p)} av ${int(T)}.`, v, { answer: dec(v), expr: `${p}/100*${T}`, solution: [`${pct(p)} = ${F(fr(p, 100))}`, `${F(fr(p, 100))} av ${int(T)} = ${dec(v)}`] }); },
      (r) => { const p = r.pick([30, 40, 60, 70, 75, 5, 15, 80, 90]), T = r.int(1, 30) * 20, v = fr(p * T, 100); return calc("berakna", `Beräkna ${pct(p)} av ${int(T)}.`, v, { answer: dec(v), expr: `${p}/100*${T}`, solution: [`${dec(fr(p, 100))} · ${int(T)} = ${dec(v)}`] }); },
    ],
    C: [
      (r) => { const p = r.int(6, 48) * 2 + 1, T = r.int(2, 40) * 50, v = fr(p * T, 100); return calc("berakna", `Beräkna ${pct(p)} av ${int(T)}.`, v, { answer: dec(v), expr: `${p}/100*${T}`, solution: [`${dec(fr(p, 100))} · ${int(T)} = ${dec(v)}`] }); },
      (r) => { const price = r.int(4, 40) * 50, p = r.pick([15, 20, 30, 35, 40, 45, 60]), item = r.pick(ITEMS), v = fr(price * (100 - p), 100); return calc("textuppgift", `En ${item} som kostar ${kr(price)} säljs med ${pct(p)} rabatt. Vad blir det nya priset?`, v, { answer: `${dec(v)}${NB}kr`, expr: `${price}*(1-${p}/100)`, solution: [`Kvar att betala: ${pct(100 - p)}.`, `${dec(fr(100 - p, 100))} · ${int(price)} = ${dec(v)} kr`] }); },
    ],
    A: [
      (r) => { const b = r.pick([25, 50, 20, 75, 5]), a = r.pick([36, 48, 64, 12, 28, 44, 16, 32, 84, 88, 56, 72]); return reason("bevis", `Visa att ${pct(a)} av ${b} är lika mycket som ${pct(b)} av ${a}. Förklara varför det gäller för alla tal, och använd idén för att räkna ut ${pct(a)} av ${b} i huvudet.`, `${pct(a)} av ${b} = {${a}·${b}/100} = ${pct(b)} av ${a}, eftersom ordningen i en multiplikation inte spelar någon roll. ${pct(b)} av ${a} är lätt att räkna ut: ${dec(fr(a * b, 100))}.`); },
      (r) => { const p = r.pick([15, 35, 45, 65, 85, 55]), T = r.int(2, 30) * 20, v = fr(p * T, 100); return reason("konstruera", `Beskriv två olika sätt att räkna ut ${pct(p)} av ${int(T)} med huvudräkning och förklara varför de ger samma svar.`, `Svaret är ${dec(v)}. Till exempel: (1) dela upp ${pct(p)} i enklare delar som 10${NB}% och 5${NB}% och lägg ihop dem, (2) beräkna 1${NB}% (${dec(fr(T, 100))}) och multiplicera med ${p}. Båda sätten är olika uppdelningar av samma multiplikation ${dec(fr(p, 100))} · ${int(T)}.`); },
      (r) => {
        const [T, gp, pg, pb] = until(() => { const T = r.pick([200, 400, 600, 800]), gp = r.pick([40, 45, 55, 60]), pg = r.pick([10, 20, 25, 30]), pb = r.pick([10, 20, 25, 30]); const girls = (T * gp) / 100; return pg !== pb && Number.isInteger((girls * pg) / 100) && Number.isInteger(((T - girls) * pb) / 100) && [T, gp, pg, pb]; });
        const girls = (T * gp) / 100, boys = T - girls, n = (girls * pg) / 100 + (boys * pb) / 100, v = fr(n * 100, T);
        return calc("problemlosning", `På en skola går ${T} elever. ${pct(gp)} är flickor. ${pct(pg)} av flickorna och ${pct(pb)} av pojkarna spelar i skolans orkester. Hur många procent av alla elever spelar i orkestern?`, v, { answer: pct(v), expr: `(${gp}*${pg}+${100 - gp}*${pb})/100`, solution: [`${girls} flickor och ${boys} pojkar.`, `${(girls * pg) / 100} + ${(boys * pb) / 100} = ${n} elever spelar i orkestern.`, `${raw(n, T)} = ${pct(v)}`] });
      },
    ],
    Extra: [],
  },
};

const hela: Subtopic = {
  id: "procent-hela", area: "procent", name: "Andelen och det hela", fromGrade: 6,
  gens: {
    E: [
      (r) => { const [T, k] = until(() => { const T = r.pick([10, 20, 25, 50, 200, 400]), k = r.int(1, T - 1); return Number.isInteger((k * 100) / T) && [T, k]; }); return calc("berakna", `Hur många procent är ${k} av ${T}?`, fr(k * 100, T), { answer: pct(fr(k * 100, T)), expr: `${k}/${T}*100`, solution: [`${raw(k, T)} = ${dec(fr(k, T))} = ${pct(fr(k * 100, T))}`] }); },
      (r) => { const T = r.pick([20, 25, 40, 50]), k = until(() => { const k = r.int(Math.floor(T / 2), T - 1); return Number.isInteger((k * 100) / T) && k; }), nm = r.pick(NAMES); return calc("textuppgift", `${nm} fick ${k} rätt av ${T} möjliga på ett prov. Hur många procent rätt är det?`, fr(k * 100, T), { answer: pct(fr(k * 100, T)), expr: `${k}/${T}*100`, solution: [`${raw(k, T)} = ${pct(fr(k * 100, T))}`] }); },
    ],
    C: [
      (r) => { const [p, T, v] = until(() => { const p = r.pick([15, 35, 45, 12, 8, 60, 75, 5, 30, 40]), T = r.int(2, 40) * 20, v = (p * T) / 100; return Number.isInteger(v) && [p, T, v]; }); return calc("omvant", `${pct(p)} av ett tal är ${int(v)}. Vilket är talet?`, fr(T), { expr: `${p}/100*x = ${v}`, solution: [`1${NB}% av talet är ${int(v)} / ${p} = ${dec(fr(v, p))}.`, `Hela talet är 100 · ${dec(fr(v, p))} = ${int(T)}.`] }); },
      (r) => { const old = r.int(2, 60) * 100, p = r.pick([10, 20, 25, 30, 40, 60]), item = r.pick(ITEMS), now = (old * (100 - p)) / 100; return calc("omvant", `Efter ${pct(p)} rabatt kostar en ${item} ${kr(now)}. Vad kostade den före rabatten?`, fr(old), { answer: kr(old), expr: `x*${100 - p}/100 = ${now}`, solution: [`${kr(now)} är ${pct(100 - p)} av det gamla priset.`, `${int(now)} / ${dec(fr(100 - p, 100))} = ${int(old)} kr`] }); },
    ],
    A: [
      (r) => {
        const [p, q] = r.pick([[40, 50], [20, 50], [25, 40], [30, 50], [20, 36], [10, 25], [60, 75], [50, 60], [25, 50], [40, 60]]);
        const [T, k] = until(() => { const T = r.int(1, 30) * 10, k = (T * (q - p)) / (100 - q); return Number.isInteger(k) && Number.isInteger((p * T) / 100) && [T, k]; });
        return calc("problemlosning", `I en burk är ${pct(p)} av kulorna röda. När man lägger i ${k} röda kulor till blir andelen röda kulor ${pct(q)}. Hur många kulor fanns det i burken från början?`, fr(T), { expr: `(${p}/100*x+${k})/(x+${k}) = ${q}/100`, solution: [`Kulorna som inte är röda är lika många före och efter: ${pct(100 - p)} av x = ${pct(100 - q)} av (x + ${k}).`, `x = ${T}`] });
      },
      (r) => {
        const pf = fr(...r.pick([[60, 1], [75, 1], [40, 1], [30, 1], [35, 1], [25, 2], [75, 2], [15, 1], [80, 1], [125, 2], [45, 1]]) as [number, number]), unit = div(pf, fr(100)).d;
        const [lo, hi, list] = until(() => { const lo = r.int(14, 24), hi = lo + r.int(8, 14), list: number[] = []; for (let n = lo; n <= hi; n++) if (n % unit === 0) list.push(n); return list.length > 0 && [lo, hi, list] as [number, number, number[]]; });
        return reason("flera-losningar", `I en klass är exakt ${pct(pf)} av eleverna flickor. Vilka elevantal från ${lo} till ${hi} är möjliga? Motivera.`, `${pct(pf)} = ${F(div(pf, fr(100)))}, så elevantalet måste vara delbart med ${unit}: ${list.join(", ")}.`);
      },
      (r) => { const p = r.pick([20, 50, 25, 10, 60, 75, 40, 80]), v = fr(100 * p, 100 - p); return calc("omvant", `Ett pris sänks med ${pct(p)}. Med hur många procent måste det nya priset höjas för att priset ska bli detsamma som från början? Förklara varför svaret inte är ${pct(p)}.`, v, { answer: pct(v), expr: `${100 - p}/100*(1+x/100) = 1`, solution: [`Efter sänkningen är priset ${pct(100 - p)} av det gamla. Höjningen räknas på det lägre priset och måste därför vara större än ${pct(p)}.`, `Förändringsfaktorn ska vara ${raw(100, 100 - p)}, alltså en höjning med ${pct(v)}.`] }); },
    ],
    Extra: [],
  },
};

const forandring: Subtopic = {
  id: "procent-forandring", area: "procent", name: "Förändringsfaktor och procentuell förändring", fromGrade: 6,
  gens: {
    E: [
      (r, g) => { const up = r.bool(), p = up ? r.int(1, g >= 8 ? 150 : 95) : r.int(1, 95), v = fr(up ? 100 + p : 100 - p, 100); return calc("begrepp", `Vilken förändringsfaktor motsvarar en ${up ? "ökning" : "minskning"} med ${pct(p)}?`, v, { answer: dec(v), expr: `1${up ? "+" : "-"}${p}/100`, solution: [`100${NB}% ${up ? "+" : "−"} ${pct(p)} = ${pct(up ? 100 + p : 100 - p)} = ${dec(v)}`] }); },
      (r) => { const up = r.bool(), p = r.pick([10, 20, 25, 50, 5]), price = r.int(2, 50) * 20, v = fr(price * (up ? 100 + p : 100 - p), 100); return calc("berakna", `Ett pris på ${kr(price)} ${up ? "höjs" : "sänks"} med ${pct(p)}. Vad blir det nya priset?`, v, { answer: `${dec(v)}${NB}kr`, expr: `${price}*(1${up ? "+" : "-"}${p}/100)`, solution: [`${pct(p)} av ${int(price)} kr är ${dec(fr(price * p, 100))} kr.`, `${int(price)} ${up ? "+" : "−"} ${dec(fr(price * p, 100))} = ${dec(v)} kr`] }); },
    ],
    C: [
      (r) => { const up = r.bool(), p = r.pick([5, 8, 12, 15, 24, 30, 35, 45]), old = r.int(2, 12) * 100, now = (old * (up ? 100 + p : 100 - p)) / 100; return calc("berakna", `Priset på en vara ändras från ${kr(old)} till ${kr(now)}. Hur stor är förändringen i procent?`, fr(up ? p : -p), { answer: `En ${up ? "ökning" : "minskning"} med ${pct(p)}`, acceptable: [`${p} %`, `${up ? "" : "-"}${p} %`], expr: `(${now}-${old})/${old}*100`, solution: [`Förändringen är ${int(Math.abs(now - old))} kr.`, `${raw(Math.abs(now - old), old)} = ${pct(p)}`] }); },
      (r) => {
        const [old, p1, p2, v] = until(() => { const old = r.int(2, 50) * 100, p1 = r.pick([10, 20, 25, 50]), p2 = r.pick([10, 20, 30, 40]), v = (old * (100 + p1) * (100 - p2)) / 10000; return Number.isInteger(v) && [old, p1, p2, v]; });
        return calc("berakna", `En vara kostar ${kr(old)}. Priset höjs först med ${pct(p1)} och sänks sedan med ${pct(p2)}. Vad kostar varan efter de två ändringarna?`, fr(v), { answer: kr(v), expr: `${old}*(1+${p1}/100)*(1-${p2}/100)`, solution: [`${int(old)} · ${dec(fr(100 + p1, 100))} · ${dec(fr(100 - p2, 100))} = ${int(v)} kr`] });
      },
      (r) => { const a = r.pick([2, 4, 5, 8, 10, 20, 25, 40]), b = until(() => { const b = a + r.int(1, 15); return Number.isInteger(((b - a) * 100) / a) && b; }), what = r.pick(["elever som cyklar till skolan", "hushåll som har elbil", "röster på ett parti", "elever som äter skollunch varje dag"]); return { type: "begrepp", text: `Andelen ${what} ökar från ${pct(a)} till ${pct(b)}. Hur stor är ökningen i procentenheter, och hur stor är den i procent?`, answer: `${b - a} procentenheter och ${pct(((b - a) * 100) / a)}`, solution: [`${b} − ${a} = ${b - a} procentenheter.`, `${raw(b - a, a)} = ${pct(((b - a) * 100) / a)}`] }; },
    ],
    A: [
      (r) => { const p = r.pick([10, 20, 25, 30, 40, 50, 5, 15]), u = fr(100 + p, 100), d = fr(100 - p, 100), prod = mul(u, d); return reason("generalisera", `Ett pris höjs med ${pct(p)} och sänks sedan med ${pct(p)}. Blir slutpriset högre, lägre eller detsamma som från början? Visa med förändringsfaktorer och förklara varför svaret inte beror på vad varan kostar.`, `Lägre. ${dec(u)} · ${dec(d)} = ${dec(prod)}, alltså en minskning med ${pct(mul(sub(fr(1), prod), fr(100)))} oavsett startpris. Sänkningen räknas på ett högre pris än höjningen.`); },
      (r) => { const p = r.pick([10, 20, 30, 40, 50, 25, 5, 15]), tot = fr((100 + p) ** 2 - 10000, 100); return calc("omvant", `Efter två lika stora procentuella höjningar har ett pris ökat med ${pct(tot)} totalt. Hur stor var varje höjning? Förklara varför den inte är hälften av ${pct(tot)}.`, fr(p), { answer: pct(p), expr: `(1+x/100)^2 = ${X(fr((100 + p) ** 2, 10000))}`, solution: [`Förändringsfaktorn två gånger ska ge ${dec(fr((100 + p) ** 2, 10000))}: ${dec(fr(100 + p, 100))} · ${dec(fr(100 + p, 100))} = ${dec(fr((100 + p) ** 2, 10000))}.`, `Den andra höjningen räknas på ett pris som redan har höjts, så varje höjning är mindre än hälften av totalen.`] }); },
      (r) => { const p = r.pick([2, 3, 4, 5, 10]), n = r.pick([3, 4, 5]), nm = r.pick(NAMES), f = powF(fr(100 + p, 100), n); return reason("felanalys", `En lön höjs med ${pct(p)} varje år. ${nm} påstår att lönen efter ${n} år har ökat med exakt ${pct(p * n)}. Stämmer det? Avgör om den verkliga ökningen är större eller mindre och motivera.`, `Nej, ökningen blir större: ${dec(fr(100 + p, 100))}^${n} ${eq(roundTo(f, 4), f) ? "=" : "≈"} ${approx(f, 4)}, alltså ungefär ${approx(mul(sub(f, fr(1)), fr(100)), 1)}${NB}%. Varje höjning räknas på en lön som redan har höjts.`); },
    ],
    Extra: [],
  },
};

const extra: Gen[] = [
  (r) => { const [W, p, q] = r.pick([[100, 99, 98], [200, 99, 98], [100, 99, 95], [50, 98, 96], [60, 90, 80], [120, 95, 90], [80, 99, 96], [100, 98, 95], [300, 99, 97], [40, 95, 90]]); const v = fr(W * (100 - p), 100 - q), item = r.pick(["gurkor", "svampar", "meloner", "bär"]); return calc("problemlosning", `${W} kg ${item} består till ${pct(p)} av vatten. Efter några dagar i solen har vattenhalten sjunkit till ${pct(q)}. Hur mycket väger ${item === "bär" ? "bären" : item + "na"} nu?`, v, { answer: `${dec(v)} kg`, expr: `x*${100 - q}/100 = ${W}*${100 - p}/100`, solution: [`Det som inte är vatten väger ${dec(fr(W * (100 - p), 100))} kg och ändras inte.`, `Nu är det ${pct(100 - q)} av vikten: ${dec(fr(W * (100 - p), 100))} / ${dec(fr(100 - q, 100))} = ${dec(v)} kg.`] }); },
  (r) => { const [V, c, q, v] = until(() => { const V = r.pick([2, 4, 5, 6, 10]), c = r.pick([20, 25, 30, 40, 50]), q = r.pick([5, 8, 10, 15, 20]), v = fr(V * (c - q), q); return q < c && terminating(v) && [V, c, q, v] as [number, number, number, Frac]; }); return calc("problemlosning", `En saft innehåller ${pct(c)} koncentrat. Hur mycket vatten ska man tillsätta till ${V} liter av saften för att halten ska bli ${pct(q)}?`, v, { answer: `${dec(v)} liter`, expr: `${c}*${V}/(${V}+x) = ${q}`, solution: [`Mängden koncentrat är ${dec(fr(c * V, 100))} liter och ändras inte.`, `Den ska vara ${pct(q)} av blandningen: ${dec(fr(c * V, 100))} / ${dec(fr(q, 100))} = ${dec(add(v, fr(V)))} liter totalt, alltså ${dec(v)} liter vatten till.`] }); },
  (r) => { const p = r.pick([25, 50, 100, 60, 150, 300, 20]), v = fr(100 * p, 100 + p); return calc("omvant", `A är ${pct(p)} större än B. Hur många procent mindre är B än A?`, v, { answer: pct(v), expr: `(1+${p}/100)*(1-x/100) = 1`, solution: [`A = ${dec(fr(100 + p, 100))} · B, så B = ${F(fr(100, 100 + p))} · A.`, `B är ${pct(v)} mindre än A.`] }); },
  (r, g) => {
    const [n1, n2, p1, p2] = until(() => { const n1 = r.pick([15, 20, 25, 30]), n2 = r.pick([15, 20, 25, 30]), p1 = r.pick([40, 60, 20, 80]), p2 = r.pick([40, 60, 20, 80]); return n1 !== n2 && p1 !== p2 && Number.isInteger((n1 * p1) / 100) && Number.isInteger((n2 * p2) / 100) && [n1, n2, p1, p2]; });
    const girls = (n1 * p1 + n2 * p2) / 100, v = fr(girls * 100, n1 + n2);
    return calc("problemlosning", `I klass ${g}A går ${n1} elever och ${pct(p1)} av dem är flickor. I klass ${g}B går ${n2} elever och ${pct(p2)} av dem är flickor. Hur stor andel av alla elever i de två klasserna är flickor? Förklara varför svaret inte är ${pct((p1 + p2) / 2)}.`, v, { answer: pct(v), expr: `(${n1}*${p1}+${n2}*${p2})/(${n1}+${n2})`, solution: [`${(n1 * p1) / 100} + ${(n2 * p2) / 100} = ${girls} flickor av ${n1 + n2} elever.`, `Klasserna är olika stora, så den större klassen väger tyngre än den mindre.`] });
  },
  (r) => {
    const p = r.pick([100, 50, 25, 20]), m = r.pick([10, 5, 3, 2, 4]), f = fr(100 + p, 100); let v = fr(1), n = 0; while (cmp(v, fr(m)) <= 0) { v = mul(v, f); n++; }
    return calc("problemlosning", `Antalet bakterier i en odling ökar med ${pct(p)} varje timme. Efter hur många hela timmar har antalet för första gången blivit mer än ${m} gånger så stort som från början?`, fr(n), { answer: `${n} timmar`, solution: [`Förändringsfaktorn är ${dec(f)} per timme.`, `${dec(f)}^${n - 1} ${ae(powF(f, n - 1))} ${approx(powF(f, n - 1), 2)} och ${dec(f)}^${n} ${ae(powF(f, n))} ${approx(powF(f, n), 2)}.`] });
  },
];

export const PROCENT: Subtopic[] = [andel, delen, hela, forandring].map((s) => ({ ...s, gens: { ...s.gens, Extra: extra } }));
