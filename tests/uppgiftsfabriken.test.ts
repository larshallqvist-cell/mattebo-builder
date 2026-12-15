import { describe, expect, test } from "bun:test";
import {
  LEVELS, MAX_TASKS, SUBTOPICS, checkTask, defaultConfig, evalExpr, fr, generateWorksheet, levelCounts, makeRng, mixSeed,
  paginate, parseConfig, parseMath, plain, subtopicsFor, type Level, type WorksheetConfig,
} from "../src/lib/uppgiftsfabriken";

const BAD = /NaN|undefined|Infinity|null|\[object|\d\.\d|--|\+ −|− −|(^|[\s(=«])-\d/;
const texts = (d: { text: string; answer: string; solution?: string[]; hints?: string[] }) => [d.text, d.answer, ...(d.solution ?? []), ...(d.hints ?? [])];

describe("Uppgiftsfabriken – uppgiftsmotorn", () => {
  test("alla uppgiftstyper ger giltiga uppgifter och facit som stämmer", () => {
    let checked = 0, made = 0;
    for (const sub of SUBTOPICS) for (const level of LEVELS) {
      expect(sub.gens[level].length).toBeGreaterThan(0);
      sub.gens[level].forEach((gen, gi) => {
        for (let grade = sub.fromGrade; grade <= 9; grade++) for (let s = 0; s < 60; s++) {
          const where = `${sub.id} ${level} #${gi} åk ${grade} frö ${s}`;
          const d = gen(makeRng(mixSeed(s, gi, grade)), grade);
          made++;
          for (const t of texts(d)) {
            if (!t.trim() || BAD.test(t)) throw new Error(`${where}: ogiltig text «${t}»`);
            for (const seg of parseMath(t)) if (seg.t === "text" && /[{}]/.test(seg.v)) throw new Error(`${where}: trasig formel «${t}»`);
          }
          if (d.value) { expect(Number.isSafeInteger(d.value.n)).toBe(true); expect(d.value.d).toBeGreaterThan(0); }
          const ok = checkTask({ mathExpression: d.expr, answerValue: d.value, answerType: d.answerType ?? "value" });
          if (ok === false) throw new Error(`${where}: facit stämmer inte. ${d.text} → ${d.answer} (${d.expr})`);
          if (ok) checked++;
        }
      });
    }
    expect(made).toBeGreaterThan(10000);
    expect(checked).toBeGreaterThan(5000);
  });

  test("A- och Extra-uppgifter är inte bara större tal: de kräver resonemang, omvända problem eller problemlösning", () => {
    const routine = new Set(["berakna", "begrepp", "textuppgift"]);
    for (const sub of SUBTOPICS) for (const level of ["A", "Extra"] as Level[]) sub.gens[level].forEach((gen, gi) => {
      const d = gen(makeRng(gi + 1), 9);
      if (routine.has(d.type)) throw new Error(`${sub.id} ${level} #${gi} är en rutinuppgift (${d.type})`);
    });
  });

  test("samma inställningar ger exakt samma blad, ett annat frö ger ett annat", () => {
    const c: WorksheetConfig = { ...defaultConfig(8), subtopics: subtopicsFor(8).map((s) => s.id), count: 60, seed: 4711 };
    expect(generateWorksheet(c)).toEqual(generateWorksheet({ ...c }));
    expect(generateWorksheet({ ...c, seed: 4712 }).tasks.map((t) => t.text)).not.toEqual(generateWorksheet(c).tasks.map((t) => t.text));
  });

  test("inga identiska uppgifter på samma blad, även med 200 uppgifter", () => {
    for (const grade of [6, 7, 8, 9]) for (const seed of [1, 2, 3]) {
      const w = generateWorksheet({ ...defaultConfig(grade), subtopics: subtopicsFor(grade).map((s) => s.id), count: MAX_TASKS, seed });
      expect(w.missing).toBe(0);
      expect(w.tasks.length).toBe(MAX_TASKS);
      expect(new Set(w.tasks.map((t) => plain(t.text))).size).toBe(MAX_TASKS);
      expect(new Set(w.tasks.map((t) => t.id)).size).toBe(MAX_TASKS);
    }
  });

  test("ett smalt urval som tar slut rapporterar hur många uppgifter som saknas i stället för att upprepa", () => {
    const w = generateWorksheet({ ...defaultConfig(7), subtopics: ["aritmetik-potenser"], dist: { E: 100, C: 0, A: 0, Extra: 0 }, count: 200, seed: 5 });
    expect(w.missing).toBeGreaterThan(0);
    expect(w.tasks.length + w.missing).toBe(200);
    expect(new Set(w.tasks.map((t) => plain(t.text))).size).toBe(w.tasks.length);
  });

  test("svårighetsfördelningen följer procenten och summan blir alltid rätt antal", () => {
    expect(levelCounts(20, { E: 50, C: 30, A: 15, Extra: 5 })).toEqual({ E: 10, C: 6, A: 3, Extra: 1 });
    expect(levelCounts(7, { E: 1, C: 1, A: 1, Extra: 0 })).toEqual({ E: 3, C: 2, A: 2, Extra: 0 });
    expect(levelCounts(5, { E: 0, C: 0, A: 0, Extra: 0 })).toEqual({ E: 5, C: 0, A: 0, Extra: 0 });
    for (let n = 1; n <= 200; n += 13) expect(Object.values(levelCounts(n, { E: 33, C: 33, A: 33, Extra: 1 })).reduce((a, b) => a + b)).toBe(n);
    const w = generateWorksheet({ ...defaultConfig(7), count: 20, order: "stigande" });
    expect(w.tasks.map((t) => t.level).join("")).toBe("E".repeat(10) + "C".repeat(6) + "A".repeat(3) + "Extra");
  });

  test("varje uppgift bär hela uppgiftskontraktet, och resonemangsuppgifter märks för lärarbedömning", () => {
    const w = generateWorksheet({ ...defaultConfig(9), subtopics: subtopicsFor(9).map((s) => s.id), count: 120, dist: { E: 25, C: 25, A: 25, Extra: 25 }, seed: 9 });
    for (const t of w.tasks) {
      expect(t.grade).toBe(9);
      expect(t.acceptable.length).toBeGreaterThan(0);
      expect(typeof t.seed).toBe("number");
      expect(t.manual).toBe(t.answerType === "reasoning");
      expect(SUBTOPICS.find((s) => s.id === t.subtopic)?.area).toBe(t.area);
    }
    expect(w.tasks.some((t) => t.manual)).toBe(true);
    expect(w.tasks.filter((t) => t.level === "E").every((t) => !t.manual)).toBe(true);
  });

  test("delmoment för högre årskurser kommer inte med på ett blad för yngre", () => {
    expect(subtopicsFor(6).some((s) => s.id === "aritmetik-tiopotenser")).toBe(false);
    const w = generateWorksheet({ ...defaultConfig(6), subtopics: ["aritmetik-tiopotenser"], count: 5 });
    expect(w.tasks.length).toBe(0);
    expect(w.missing).toBe(5);
  });

  test("sparade inställningar repareras till tillåtna värden", () => {
    const c = parseConfig({ grade: 12, count: 5000, columns: 7, subtopics: ["brak-addsub", "hittepå", "brak-addsub"], dist: { E: -5, C: "x", A: 300 }, facit: "allt" });
    expect(c.grade).toBe(7); expect(c.count).toBe(200); expect(c.columns).toBe(2);
    expect(c.subtopics).toEqual(["brak-addsub"]);
    expect(c.dist.E).toBe(0); expect(c.dist.A).toBe(100); expect(c.facit).toBe("svar");
    expect(parseConfig(defaultConfig(8))).toEqual(defaultConfig(8));
    expect(parseConfig(null)).toEqual(defaultConfig(7));
  });

  test("exakt räkning: bråk, potenser och underförstådd multiplikation", () => {
    expect(evalExpr("1/3+1/6")).toEqual(fr(1, 2));
    expect(evalExpr("2*(x+3)-x", { x: fr(5) })).toEqual(fr(11));
    expect(evalExpr("3.2*10^-4")).toEqual(fr(32, 100000));
    expect(evalExpr("-2^2")).toEqual(fr(-4));
    expect(() => evalExpr("1/0")).toThrow();
    expect(checkTask({ mathExpression: "2*x+3 = 11", answerValue: fr(4), answerType: "value" })).toBe(true);
    expect(checkTask({ mathExpression: "2*x+3 = 11", answerValue: fr(5), answerType: "value" })).toBe(false);
    expect(checkTask({ mathExpression: "2*(x+3)+x = 3*x+6", answerType: "expression" })).toBe(true);
    expect(checkTask({ mathExpression: "2*(x+3)+x = 3*x+5", answerType: "expression" })).toBe(false);
  });

  test("bråk och potenser i texten tolkas rätt", () => {
    expect(parseMath("Beräkna {3/4} + {2 1/3}.")).toEqual([{ t: "text", v: "Beräkna " }, { t: "frac", w: undefined, n: "3", d: "4" }, { t: "text", v: " + " }, { t: "frac", w: "2", n: "1", d: "3" }, { t: "text", v: "." }]);
    expect(parseMath("{12 · 11/2}")).toEqual([{ t: "frac", w: undefined, n: "12 · 11", d: "2" }]);
    expect(parseMath("x^2 och 10^{−4}")).toEqual([{ t: "text", v: "x" }, { t: "sup", v: "2" }, { t: "text", v: " och 10" }, { t: "sup", v: "−4" }]);
  });

  test("sidbrytning: spalterna fylls uppifrån och ned, och ingen uppgift delas", () => {
    expect(paginate([40, 40, 40, 40, 40], 2, 100, 100)).toEqual([[[0, 1], [2, 3]], [[4]]]);
    expect(paginate([40, 40, 40], 1, 50, 100)).toEqual([[[0]], [[1, 2]]]);
    expect(paginate([300, 10], 2, 100, 100)).toEqual([[[0], [1]]]);
    expect(paginate([], 2, 100, 100)).toEqual([]);
    const flat = paginate(Array(57).fill(33), 3, 200, 240).flat(2);
    expect(flat).toEqual(Array.from({ length: 57 }, (_, i) => i));
  });
});
