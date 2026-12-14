/** Uppgiftsfabriken – Algebra och ekvationer. */
import { F, MINUS, NAMES, calc, fr, gcd, int, lcm, reason, until, type Draft, type Gen, type Subtopic } from "./core";

const co = (a: number, v: string) => (a === 1 ? v : a === -1 ? `${MINUS}${v}` : `${int(a)}${v}`);
/** ax + b written the way a textbook does: 3x + 4, x − 2, −x + 5. */
export const lin = (a: number, b: number, v = "x") => (a === 0 ? int(b) : b === 0 ? co(a, v) : `${co(a, v)} ${b < 0 ? MINUS : "+"} ${Math.abs(b)}`);
const la = (a: number, b: number) => `${a}*x+(${b})`;
const seq = (start: number, d: number, n = 4) => Array.from({ length: n }, (_, i) => int(start + i * d)).join(", ");

const uttryck: Subtopic = {
  id: "algebra-uttryck", area: "algebra", name: "Uttryck och förenkling", fromGrade: 6,
  gens: {
    E: [
      (r) => { const v = r.pick(["x", "y", "a", "b", "n"]), a = r.int(2, 9), b = r.int(2, 9), c = r.bool() ? r.int(1, 9) : 0; return { type: "berakna", text: `Förenkla ${a}${v} ${c ? `+ ${c} ` : ""}+ ${b}${v}.`, answer: lin(a + b, c, v), answerType: "expression", expr: `${a}*x+${c}+${b}*x = ${la(a + b, c)}`, solution: [`${a}${v} + ${b}${v} = ${a + b}${v}`] }; },
      (r) => {
        const [n1, n2] = r.shuffle(NAMES), k = r.int(2, 9);
        const [text, answer] = r.pick([
          [`${n1} är x år. ${n2} är ${k} år äldre. Skriv ett uttryck för hur gammal ${n2} är.`, `x + ${k}`],
          [`En biobiljett kostar x kr. Skriv ett uttryck för vad ${k} biljetter kostar.`, `${k}x`],
          [`${n1} har x kr och köper en bok för ${k * 10} kr. Skriv ett uttryck för hur mycket ${n1} har kvar.`, `x ${MINUS} ${k * 10}`],
          [`En påse med x karameller delas lika mellan ${k} barn. Skriv ett uttryck för hur många karameller varje barn får.`, `{x/${k}}`],
          [`${n1} springer x km varje dag i ${k} dagar och sedan ${k + 1} km till. Skriv ett uttryck för den totala sträckan.`, `${k}x + ${k + 1}`],
        ]);
        return { type: "begrepp", text, answer, answerType: "expression" };
      },
    ],
    C: [
      (r) => { const c = r.int(1, 5), a = c + r.int(1, 6), b = r.int(1, 6), d = r.int(1, 6), e = r.int(1, 9); return { type: "berakna", text: `Förenkla ${a}x + ${b}y ${MINUS} ${c}x + ${d}y ${MINUS} ${e}.`, answer: `${co(a - c, "x")} + ${co(b + d, "y")} ${MINUS} ${e}`, answerType: "expression", expr: `${a}*x+${b}*y-${c}*x+${d}*y-${e} = ${a - c}*x+${b + d}*y-${e}`, solution: [`x-termer: ${a}x ${MINUS} ${c}x = ${co(a - c, "x")}`, `y-termer: ${b}y + ${d}y = ${b + d}y`] }; },
      (r, g) => {
        const kind = g >= 8 ? r.int(0, 2) : g === 7 ? r.int(0, 1) : 0;
        if (kind === 0) { const a = r.int(2, 6), b = r.int(1, 8), c = r.int(1, 7); return { type: "berakna", text: `Förenkla ${a}(x + ${b}) + ${c}x.`, answer: lin(a + c, a * b), answerType: "expression", expr: `${a}*(x+${b})+${c}*x = ${la(a + c, a * b)}`, solution: [`${a}(x + ${b}) = ${a}x + ${a * b}`, `${a}x + ${a * b} + ${c}x = ${lin(a + c, a * b)}`] }; }
        if (kind === 1) { const c = r.int(1, 5), a = c + r.int(1, 6), b = r.int(1, 9); return { type: "berakna", text: `Förenkla ${a}x ${MINUS} (${co(c, "x")} ${MINUS} ${b}).`, answer: lin(a - c, b), answerType: "expression", expr: `${a}*x-(${c}*x-${b}) = ${la(a - c, b)}`, solution: [`Minustecknet framför parentesen byter tecken på båda termerna: ${a}x ${MINUS} ${co(c, "x")} + ${b}`, `= ${lin(a - c, b)}`] }; }
        const c = r.int(2, 4), a = c + r.int(1, 4), b = r.int(1, 6), d = r.int(1, 6);
        return { type: "berakna", text: `Förenkla ${a}(x ${MINUS} ${b}) ${MINUS} ${c}(x + ${d}).`, answer: lin(a - c, -a * b - c * d), answerType: "expression", expr: `${a}*(x-${b})-${c}*(x+${d}) = ${la(a - c, -a * b - c * d)}`, solution: [`${a}x ${MINUS} ${a * b} ${MINUS} ${c}x ${MINUS} ${c * d}`, `= ${lin(a - c, -a * b - c * d)}`] };
      },
      (r) => { const a = r.int(1, 9), b = r.int(2, 5); return { type: "textuppgift", text: `En rektangel har sidorna x + ${a} och ${b}x (i cm). Skriv ett förenklat uttryck för rektangelns omkrets.`, answer: lin(2 + 2 * b, 2 * a), answerType: "expression", expr: `2*(x+${a})+2*${b}*x = ${la(2 + 2 * b, 2 * a)}`, solution: [`Omkretsen är 2(x + ${a}) + 2 · ${b}x = 2x + ${2 * a} + ${2 * b}x`, `= ${lin(2 + 2 * b, 2 * a)}`] }; },
    ],
    A: [
      (r) => { const a = r.int(2, 7), b = r.int(3, 14); return reason("konstruera", `Skriv tre olika uttryck som alla kan förenklas till ${lin(a, b)}. Minst ett av uttrycken ska innehålla en parentes. Visa att de stämmer.`, `Till exempel ${a + 1}x + ${b} ${MINUS} x,   ${lin(a, b + 3)} ${MINUS} 3   och   2(x + 1) + ${lin(a - 2, b - 2)}.`); },
      (r) => {
        const nm = r.pick(NAMES);
        if (r.bool()) { const a = r.int(2, 7), b = r.int(2, 9), x0 = r.int(2, 5); return reason("felanalys", `${nm} förenklar ${lin(a, b)} till ${a + b}x. Förklara vad som är fel och visa med x = ${x0} att uttrycken inte är lika.`, `${a}x och ${b} är inte termer av samma slag och kan inte läggas ihop. För x = ${x0} är ${lin(a, b)} = ${a * x0 + b}, men ${a + b}x = ${(a + b) * x0}.`); }
        const b = r.int(1, 6), a = b + r.int(2, 9), x0 = r.int(2, 5);
        return reason("felanalys", `${nm} förenklar ${a} ${MINUS} (x ${MINUS} ${b}) till ${a - b} ${MINUS} x. Förklara vad som är fel, ge det rätta svaret och kontrollera med x = ${x0}.`, `Minustecknet framför parentesen gäller båda termerna: ${a} ${MINUS} (x ${MINUS} ${b}) = ${a} ${MINUS} x + ${b} = ${a + b} ${MINUS} x. För x = ${x0}: ${a} ${MINUS} (${x0} ${MINUS} ${b}) = ${int(a - (x0 - b))}, och ${a + b} ${MINUS} ${x0} = ${int(a + b - x0)}, medan ${nm}s uttryck ger ${int(a - b - x0)}.`);
      },
      (r) => { const a = r.int(3, 9), m = r.int(2, 5), k = r.int(1, a - 1), c = m * k; return reason("bevis", `Tänk på ett tal. Addera ${a}. Multiplicera med ${m}. Subtrahera ${c}. Dividera med ${m}. Subtrahera talet du tänkte på. Visa med algebra att svaret alltid blir ${a - k}, vilket tal du än börjar med.`, `Kalla talet x. {${m}(x + ${a}) ${MINUS} ${c}/${m}} ${MINUS} x = {${m}x + ${m * a - c}/${m}} ${MINUS} x = x + ${a - k} ${MINUS} x = ${a - k}.`); },
      (r) => {
        const n = r.int(11, 60), a = r.int(3, 9), b = r.int(1, a - 1);
        return reason("bevis", ...r.pick<[string, string]>([
          [`Visa att summan av tre heltal som följer på varandra alltid är delbar med 3. Pröva först med ${n}, ${n + 1} och ${n + 2}.`, `${n} + ${n + 1} + ${n + 2} = ${3 * n + 3} = 3 · ${n + 1}. Allmänt: n + (n + 1) + (n + 2) = 3n + 3 = 3(n + 1).`],
          [`Visa att summan av fem heltal som följer på varandra alltid är delbar med 5. Pröva först med talen ${n} till ${n + 4}.`, `Summan är ${5 * n + 10} = 5 · ${n + 2}. Allmänt: n + (n + 1) + (n + 2) + (n + 3) + (n + 4) = 5n + 10 = 5(n + 2).`],
          [`Visa att summan av två udda tal alltid är ett jämnt tal. Pröva först med ${2 * n + 1} och ${2 * a + 1}.`, `${2 * n + 1} + ${2 * a + 1} = ${2 * n + 2 * a + 2}. Allmänt kan udda tal skrivas 2a + 1 och 2b + 1, och (2a + 1) + (2b + 1) = 2a + 2b + 2 = 2(a + b + 1), som är delbart med 2.`],
          [`Välj ett tvåsiffrigt tal, till exempel ${a * 10 + b}, och subtrahera talet du får när siffrorna byter plats. Visa att differensen alltid är delbar med 9.`, `${a * 10 + b} ${MINUS} ${b * 10 + a} = ${9 * (a - b)} = 9 · ${a - b}. Allmänt: (10a + b) ${MINUS} (10b + a) = 9a ${MINUS} 9b = 9(a ${MINUS} b).`],
          [`Visa att produkten av två heltal som följer på varandra alltid är ett jämnt tal. Pröva först med ${n} och ${n + 1}.`, `${n} · ${n + 1} = ${int(n * (n + 1))}. Av två tal som följer på varandra är alltid det ena jämnt, och ett jämnt tal gånger ett heltal är jämnt.`],
        ]));
      },
    ],
    Extra: [],
  },
};

const vardet: Subtopic = {
  id: "algebra-vardet", area: "algebra", name: "Uttryckets värde och formler", fromGrade: 6,
  gens: {
    E: [
      (r) => { const v = r.pick(["x", "a", "n", "y"]), a = r.int(2, 9), x0 = r.int(2, 9), b = r.int(-Math.min(9, a * x0 - 1), 9) || 3; return calc("berakna", `Beräkna värdet av ${lin(a, b, v)} då ${v} = ${x0}.`, fr(a * x0 + b), { expr: `${a}*${x0}+(${b})`, solution: [`${a} · ${x0} ${b < 0 ? MINUS : "+"} ${Math.abs(b)} = ${a * x0 + b}`] }); },
      (r, g) => { const v = r.pick(["x", "a", "t"]), a = r.int(2, 6), x0 = r.int(2, 8), c = g >= 7 && r.bool(0.4) ? r.int(1, a * x0 - 1) : a * x0 + r.int(1, 20); return calc("berakna", `Beräkna värdet av ${c} ${MINUS} ${a}${v} då ${v} = ${x0}.`, fr(c - a * x0), { expr: `${c}-${a}*${x0}`, solution: [`${c} ${MINUS} ${a} · ${x0} = ${c} ${MINUS} ${a * x0} = ${int(c - a * x0)}`] }); },
    ],
    C: [
      (r, g) => {
        if (g >= 8) { const a = r.int(2, 4), b = r.int(1, 6), c = r.int(1, 9), x0 = r.pick([-4, -3, -2, 2, 3, 4, 5]), v = a * x0 * x0 - b * x0 + c; return calc("berakna", `Beräkna värdet av ${a}x^2 ${MINUS} ${co(b, "x")} + ${c} då x = ${int(x0)}.`, fr(v), { expr: `${a}*(${x0})^2-${b}*(${x0})+${c}`, solution: [`${a} · ${x0 < 0 ? `(${int(x0)})` : x0}^2 ${MINUS} ${b} · ${x0 < 0 ? `(${int(x0)})` : x0} + ${c}`, `= ${a * x0 * x0} ${-b * x0 < 0 ? MINUS : "+"} ${Math.abs(b * x0)} + ${c} = ${int(v)}`] }); }
        const a = r.int(2, 5), b = r.int(1, 6), c = r.int(1, 3), x0 = r.int(2, 7), y0 = r.int(1, 5), v = a * (x0 + b) - c * y0;
        return calc("berakna", `Beräkna värdet av ${a}(x + ${b}) ${MINUS} ${co(c, "y")} då x = ${x0} och y = ${y0}.`, fr(v), { expr: `${a}*(${x0}+${b})-${c}*${y0}`, solution: [`${a} · (${x0} + ${b}) ${MINUS} ${c} · ${y0} = ${a * (x0 + b)} ${MINUS} ${c * y0} = ${int(v)}`] });
      },
      (r) => { const fixed = r.int(2, 12) * 10, rate = r.int(2, 9) * 10, t = r.int(2, 9), what = r.pick(["en kanot", "en elcykel", "ett släp", "en studsmatta"]); return calc("textuppgift", `Kostnaden i kronor för att hyra ${what} i t timmar ges av formeln ${fixed} + ${rate}t. Hur många timmar kan man hyra för ${int(fixed + rate * t)} kr?`, fr(t), { answer: `${t} timmar`, expr: `${fixed}+${rate}*x = ${fixed + rate * t}`, solution: [`${fixed} + ${rate}t = ${int(fixed + rate * t)} ger ${rate}t = ${rate * t}.`, `t = ${t}`] }); },
    ],
    A: [
      (r) => { const x0 = r.int(2, 9), c = r.int(1, 4), a = c + r.int(1, 4), d = r.int(5, 30), b = d + (c - a) * x0, k = r.int(2, 6); return calc("omvant", `För vilket värde på x har uttrycken ${lin(a, b)} och ${lin(c, d)} samma värde? Finns det något x som ger uttrycken ${lin(a, b)} och ${lin(a, b + k)} samma värde? Motivera.`, fr(x0), { answer: `x = ${x0} (båda uttrycken får då värdet ${int(a * x0 + b)}). De två sista uttrycken skiljer sig alltid med ${k} och kan därför aldrig bli lika.`, acceptable: [`${x0}`, `x = ${x0}`], expr: `${la(a, b)} = ${la(c, d)}`, solution: [`${lin(a, b)} = ${lin(c, d)} ger ${co(a - c, "x")} = ${int(d - b)}, alltså x = ${x0}.`] }); },
      (r) => { const a = r.int(2, 6), x0 = r.int(2, 9), b = a * x0, big = r.pick([50, 100, 200, 500]); return reason("generalisera", `Uttrycket ${lin(a, -b)} får olika värden för olika x. Vilket x ger värdet 0? Beskriv alla x som ger ett negativt värde och alla x som ger ett värde större än ${big}.`, `x = ${x0} ger värdet 0. Alla x som är mindre än ${x0} ger ett negativt värde. Värdet är större än ${big} när x är större än ${F(fr(big + b, a))}.`); },
      (r) => reason("generalisera", ...(([s, a]) => [`Undersök påståendet «${s}». Pröva med ett positivt heltal, ett tal mellan 0 och 1, talet 0 och ett negativt tal. Gäller påståendet alltid, ibland eller aldrig? Motivera.`, a] as [string, string])(r.pick([
        ["n^2 är större än n", "Ibland. Det stämmer för tal större än 1 och för negativa tal. För tal mellan 0 och 1 är n^2 mindre än n (0,5^2 = 0,25), och för n = 0 och n = 1 är de lika."],
        ["2n är större än n", "Ibland. Det stämmer för positiva n. För n = 0 är de lika, och för negativa n är 2n mindre än n (2 · (−3) = −6)."],
        ["n + 1 är större än n", "Alltid. Att addera 1 flyttar talet ett steg åt höger på tallinjen, vilket tal n än är."],
        ["{n/2} är mindre än n", "Ibland. Det stämmer för positiva n. För n = 0 är de lika, och för negativa n är hälften större än talet (−6 / 2 = −3)."],
        ["n^2 är ett negativt tal", "Aldrig. Ett positivt tal gånger sig självt är positivt, ett negativt tal gånger sig självt är också positivt, och 0^2 = 0."],
        ["−n är ett negativt tal", "Ibland. Det stämmer för positiva n. Om n är negativt är −n positivt (n = −4 ger −n = 4), och för n = 0 är −n = 0."],
        ["3n är delbart med 6 (n är ett heltal)", "Ibland. Det stämmer precis när n är ett jämnt heltal: 3 · 4 = 12 är delbart med 6, men 3 · 5 = 15 är det inte. (Här räcker det att pröva heltal.)"],
      ]))),
    ],
    Extra: [],
  },
};

const ekvationer: Subtopic = {
  id: "algebra-ekvationer", area: "algebra", name: "Ekvationer", fromGrade: 6,
  gens: {
    E: [
      (r) => {
        const x0 = r.int(2, 15), a = r.int(2, 9);
        const [eqn, expr, step] = r.pick([
          [`x + ${a} = ${x0 + a}`, `x+${a} = ${x0 + a}`, `Subtrahera ${a} från båda leden.`],
          [`x ${MINUS} ${a} = ${x0}`, `x-${a} = ${x0}`, `Addera ${a} till båda leden.`],
          [`${a}x = ${a * x0}`, `${a}*x = ${a * x0}`, `Dividera båda leden med ${a}.`],
          [`{x/${a}} = ${x0}`, `x/${a} = ${x0}`, `Multiplicera båda leden med ${a}.`],
        ]);
        const sol = eqn.includes(MINUS) ? x0 + a : eqn.includes("/") ? x0 * a : x0;
        return calc("berakna", `Lös ekvationen ${eqn}.`, fr(sol), { answer: `x = ${sol}`, expr, solution: [step, `x = ${sol}`] });
      },
      (r) => { const a = r.int(2, 9), x0 = r.int(2, 12), plus = r.bool(), b = r.int(1, plus ? 20 : a * x0 - 1), c = plus ? a * x0 + b : a * x0 - b; return calc("berakna", `Lös ekvationen ${a}x ${plus ? "+" : MINUS} ${b} = ${c}.`, fr(x0), { answer: `x = ${x0}`, expr: `${a}*x${plus ? "+" : "-"}${b} = ${c}`, solution: [`${a}x = ${plus ? c - b : c + b}`, `x = ${x0}`] }); },
    ],
    C: [
      (r, g) => { const x0 = g >= 8 && r.bool(0.4) ? -r.int(1, 8) : r.int(1, 12), c = r.int(1, 5), a = c + r.int(1, 5); const [b, d] = until(() => { const b = r.int(-9, 15), d = b + (a - c) * x0; return b !== 0 && d !== 0 && Math.abs(d) < 80 && [b, d]; }); return calc("berakna", `Lös ekvationen ${lin(a, b)} = ${lin(c, d)}.`, fr(x0), { answer: `x = ${int(x0)}`, expr: `${la(a, b)} = ${la(c, d)}`, solution: [`Samla x-termerna i vänsterledet: ${co(a - c, "x")} ${b < 0 ? MINUS : "+"} ${Math.abs(b)} = ${int(d)}`, `${co(a - c, "x")} = ${int(d - b)}`, `x = ${int(x0)}`] }); },
      (r, g) => { const x0 = g >= 8 && r.bool(0.3) ? -r.int(1, 6) : r.int(1, 10), c = r.int(1, 4), a = c + r.int(1, 4), b = r.int(1, 6), d = (a - c) * x0 - a * b; return calc("berakna", `Lös ekvationen ${a}(x ${MINUS} ${b}) = ${lin(c, d)}.`, fr(x0), { answer: `x = ${int(x0)}`, expr: `${a}*(x-${b}) = ${la(c, d)}`, solution: [`${a}x ${MINUS} ${a * b} = ${lin(c, d)}`, `${co(a - c, "x")} = ${int(d + a * b)}`, `x = ${int(x0)}`] }); },
      (r) => { const n = r.int(2, 6), price = r.int(6, 15) * 10, p = r.int(2, 9) * 5, tot = n * price + p; return calc("textuppgift", `${n} lika dyra biobiljetter och popcorn för ${p} kr kostar tillsammans ${int(tot)} kr. Ställ upp en ekvation och beräkna vad en biljett kostar.`, fr(price), { answer: `${n}x + ${p} = ${int(tot)} ger x = ${price}, alltså ${price} kr`, acceptable: [`${price}`, `${price} kr`], expr: `${n}*x+${p} = ${tot}`, solution: [`${n}x = ${int(tot - p)}`, `x = ${price}`] }); },
      (r, g) => {
        if (g < 8) { const a = r.int(2, 5), x0 = r.int(2, 9), b = r.int(1, 12), c = r.int(2, 8), tot = a * x0 + b + c * x0; return calc("berakna", `Lös ekvationen ${a}x + ${b} + ${c}x = ${tot}.`, fr(x0), { answer: `x = ${x0}`, expr: `${a}*x+${b}+${c}*x = ${tot}`, solution: [`${a + c}x + ${b} = ${tot}`, `${a + c}x = ${tot - b}`, `x = ${x0}`] }); }
        const a = r.int(2, 7), k = r.int(1, 9), b = r.int(1, 9);
        return calc("berakna", `Lös ekvationen {x/${a}} + ${b} = ${k + b}.`, fr(a * k), { answer: `x = ${a * k}`, expr: `x/${a}+${b} = ${k + b}`, solution: [`{x/${a}} = ${k}`, `x = ${a * k}`] });
      },
    ],
    A: [
      (r, g) => { const x0 = g >= 8 && r.bool(0.4) ? -r.int(2, 9) : r.int(2, 12), m = r.int(3, 5), c = r.int(1, 6); return reason("konstruera", `Skriv en ekvation som har lösningen x = ${int(x0)} och där x finns i båda leden. Visa att din ekvation stämmer.`, `Till exempel ${lin(m, c)} = ${lin(1, (m - 1) * x0 + c)}. Kontroll: vänsterledet blir ${int(m * x0 + c)} och högerledet blir ${int(m * x0 + c)}.`); },
      (r) => { const a = r.int(2, 6), b = r.int(2, 12), x0 = r.int(2, 9), c = a * x0 + b, xw = fr(c + b, a), nm = r.pick(NAMES); return reason("felanalys", `${nm} löser ekvationen ${a}x + ${b} = ${c} så här:   ${a}x = ${c + b},   x = ${F(xw)}.   Hitta felet och lös ekvationen korrekt. Visa också hur ${nm} själv hade kunnat upptäcka felet.`, `${nm} adderar ${b} i högerledet men ska subtrahera ${b} från båda leden: ${a}x = ${c - b}, x = ${x0}. En prövning avslöjar felet: ${a} · ${F(xw)} + ${b} = ${c + 2 * b}, inte ${c}.`); },
      (r) => { const a = r.int(2, 6), b = r.int(1, 7), k = r.int(1, 6); return reason("generalisera", `Hur många lösningar har ekvationen ${a}(x + ${b}) = ${lin(a, a * b)}? Och ekvationen ${a}(x + ${b}) = ${lin(a, a * b + k)}? Förklara skillnaden.`, `Den första stämmer för alla x, eftersom vänsterledet är ${lin(a, a * b)} – precis samma som högerledet. Den andra saknar lösning: leden skiljer sig alltid med ${k}, vilket x man än väljer.`); },
      (r) => {
        if (r.bool()) {
          const [m, n] = r.pick([[3, 2], [5, 3], [4, 3], [4, 2], [7, 3], [5, 2]]);
          const [B, k] = until(() => { const B = r.int(3, 12), k = (B * (m - n)) / (n - 1); return Number.isInteger(k) && m * B <= 70 && [B, k]; });
          const [n1, n2] = r.shuffle(NAMES);
          return calc("problemlosning", `${n1} är ${m} gånger så gammal som ${n2}. Om ${k} år är ${n1} ${n} gånger så gammal som ${n2}. Hur gamla är de nu?`, fr(B), { answer: `${n2} är ${B} år och ${n1} är ${m * B} år.`, acceptable: [`${B} och ${m * B}`], expr: `${m}*x+${k} = ${n}*(x+${k})`, solution: [`Kalla ${n2}s ålder x. Då gäller ${m}x + ${k} = ${n}(x + ${k}).`, `x = ${B}`] });
        }
        const mid = r.int(5, 60) * 2 + 1;
        return calc("problemlosning", `Summan av tre udda tal som följer på varandra är ${3 * mid}. Vilka är talen?`, fr(mid), { answer: `${mid - 2}, ${mid} och ${mid + 2}`, expr: `(x-2)+x+(x+2) = ${3 * mid}`, solution: [`Kalla det mittersta talet x: (x − 2) + x + (x + 2) = 3x = ${3 * mid}.`, `x = ${mid}`] });
      },
    ],
    Extra: [],
  },
};

const monster: Subtopic = {
  id: "algebra-monster", area: "algebra", name: "Mönster och talföljder", fromGrade: 6,
  gens: {
    E: [
      (r) => { const d = r.int(2, 9), s = r.int(1, 15); return { type: "begrepp", text: `Talföljden ${seq(s, d)}, … fortsätter enligt samma mönster. Vilka är de två nästa talen?`, answer: `${s + 4 * d} och ${s + 5 * d}`, solution: [`Talen ökar med ${d} varje gång.`] }; },
      (r) => { const d = r.int(2, 9), b = r.int(-Math.min(d - 1, 5), 9) || 1, k = r.int(4, 12); return calc("berakna", `Tal nummer n i en talföljd ges av formeln ${lin(d, b, "n")}. Vilket är tal nummer ${k}?`, fr(d * k + b), { expr: `${d}*${k}+(${b})`, solution: [`${d} · ${k} ${b < 0 ? MINUS : "+"} ${Math.abs(b)} = ${d * k + b}`] }); },
    ],
    C: [
      (r) => { const d = r.int(2, 9), s = r.int(1, 15); return { type: "generalisera", text: `Talföljden ${seq(s, d)}, … fortsätter enligt samma mönster. Skriv en formel för tal nummer n.`, answer: lin(d, s - d, "n"), answerType: "expression", solution: [`Talen ökar med ${d}, så formeln innehåller ${d}n.`, `Tal nummer 1 är ${s}, så formeln är ${lin(d, s - d, "n")}.`] }; },
      (r) => { const d = r.int(3, 9), s = r.int(1, 12), n = r.int(15, 40), T = s + (n - 1) * d; return calc("omvant", `Vilket nummer i talföljden ${seq(s, d)}, … har talet ${T}?`, fr(n), { answer: `Nummer ${n}`, expr: `${d}*x+(${s - d}) = ${T}`, solution: [`Formeln är ${lin(d, s - d, "n")}.`, `${lin(d, s - d, "n")} = ${T} ger n = ${n}.`] }); },
    ],
    A: [
      (r) => {
        const d = r.int(3, 9), s = r.int(1, d + 3), T = r.int(100, 400), b = s - d, hit = (T - b) % d === 0, lower = T - ((((T - b) % d) + d) % d);
        return reason("generalisera", `Finns talet ${T} med i talföljden ${seq(s, d)}, …? Motivera utan att skriva upp alla tal.`, hit ? `Ja. Formeln är ${lin(d, b, "n")}, och ${lin(d, b, "n")} = ${T} ger n = ${(T - b) / d}, som är ett heltal.` : `Nej. Formeln är ${lin(d, b, "n")}, och ${lin(d, b, "n")} = ${T} ger n = ${F(fr(T - b, d))}, som inte är ett heltal. De närmaste talen i följden är ${lower} och ${lower + d}.`);
      },
      (r) => {
        const [d1, d2] = r.pick([[3, 4], [3, 5], [4, 5], [2, 5], [3, 7], [4, 7], [2, 7], [5, 6]]), L = lcm(d1, d2);
        const c = r.int(Math.max(d1, d2) * 2 + 1, 35), i = r.int(1, 2), j = d1 === 2 ? 1 : r.int(1, 2);
        return reason("problemlosning", `Talföljd A börjar ${seq(c - i * d1, d1)}, … och talföljd B börjar ${seq(c - j * d2, d2)}, … Talet ${c} finns med i båda. Vilket är nästa tal som finns med i båda talföljderna? Beskriv alla gemensamma tal.`, `${c + L}. Följderna ökar med ${d1} och ${d2}, så de möts var ${L}:e steg: ${c}, ${c + L}, ${c + 2 * L}, … (formel: ${lin(L, c - L, "n")}).`);
      },
      (r) => { const d = r.int(2, 8), s = until(() => { const s = r.int(1, 15); return s !== d + 1 && s; }), nm = r.pick(NAMES); return reason("felanalys", `Talföljden ${seq(s, d)}, … ökar med ${d} varje gång. ${nm} säger därför att formeln för tal nummer n är n + ${d}. Visa att formeln är fel, förklara tankefelet och ge rätt formel.`, `Formeln n + ${d} ger ${1 + d}, ${2 + d}, ${3 + d}, … som bara ökar med 1. Ökningen ${d} ska multipliceras med n: rätt formel är ${lin(d, s - d, "n")}.`); },
    ],
    Extra: [],
  },
};

const extra: Gen[] = [
  (r) => { const k = r.int(10, 45), last = 2 * k - 1; return calc("generalisera", `Beräkna 1 + 3 + 5 + … + ${last} utan att addera alla termer. Undersök först summorna 1,   1 + 3,   1 + 3 + 5   och   1 + 3 + 5 + 7 och beskriv mönstret.`, fr(k * k), { answer: int(k * k), solution: ["Summorna är 1, 4, 9, 16: summan av de n första udda talen är n^2.", `${last} är det ${k}:e udda talet, så summan är ${k}^2 = ${int(k * k)}.`] }); },
  (r) => { const N = r.pick([40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 500]); return calc("generalisera", `Beräkna 1 + 2 + 3 + … + ${N} på ett smart sätt och förklara din metod.`, fr((N * (N + 1)) / 2), { solution: [`Para ihop första och sista talet: 1 + ${N} = ${N + 1}, 2 + ${N - 1} = ${N + 1}, och så vidare.`, `Det blir ${N / 2} par: ${N / 2} · ${N + 1} = ${int((N * (N + 1)) / 2)}.`] }); },
  (r) => { const a = r.int(3, 14), b = r.int(a + 1, 18); return { type: "problemlosning", text: `Två tal har summan ${a + b} och produkten ${a * b}. Vilka är talen?`, answer: `${a} och ${b}`, hints: ["Pröva systematiskt med tal som har rätt summa."] }; },
  (r) => {
    const [two, four, heads, legs] = r.pick([["höns", "kor", "huvuden", "ben"], ["cyklar", "bilar", "fordon", "hjul"], ["ankor", "får", "huvuden", "ben"]]);
    const h = r.int(4, 20), c = r.int(3, 15);
    return calc("problemlosning", heads === "fordon" ? `På en parkering står ${two} och ${four}. Det är ${h + c} fordon och sammanlagt ${2 * h + 4 * c} hjul. Hur många ${four} är det?` : `På en gård finns ${two} och ${four}. Tillsammans har de ${h + c} huvuden och ${2 * h + 4 * c} ben. Hur många ${four} finns det?`, fr(c), { expr: `4*x+2*(${h + c}-x) = ${2 * h + 4 * c}`, solution: [`Om alla hade ${heads === "fordon" ? "2 hjul" : "2 ben"} skulle det bli ${2 * (h + c)}. Det är ${2 * c} fler.`, `Varje ${heads === "fordon" ? "bil" : "fyrbent djur"} ger 2 extra, så svaret är ${c}.`] });
  },
  (r) => { const n = r.int(20, 99); return reason("bevis", `Visa att skillnaden mellan kvadraterna på två heltal som följer på varandra alltid är ett udda tal. Använd det du kommer fram till för att beräkna ${n + 1}^2 ${MINUS} ${n}^2 utan att kvadrera talen.`, `(n + 1)^2 ${MINUS} n^2 = n^2 + 2n + 1 ${MINUS} n^2 = 2n + 1, som alltid är udda. ${n + 1}^2 ${MINUS} ${n}^2 = 2 · ${n} + 1 = ${2 * n + 1}.`); },
  (r) => { const n = r.int(6, 25); return calc("problemlosning", `På en fest hälsar alla på varandra genom att skaka hand exakt en gång. Det blir sammanlagt ${(n * (n - 1)) / 2} handskakningar. Hur många personer är på festen?`, fr(n), { expr: `x*(x-1)/2 = ${(n * (n - 1)) / 2}`, solution: [`Med n personer skakar var och en hand med n − 1 andra, och varje handskakning räknas då två gånger: {n(n − 1)/2}.`, `{${n} · ${n - 1}/2} = ${(n * (n - 1)) / 2}`] }); },
];

export const ALGEBRA: Subtopic[] = [uttryck, vardet, ekvationer, monster].map((s) => ({ ...s, gens: { ...s.gens, Extra: extra } }));
void gcd; void (0 as unknown as Draft | Gen);
