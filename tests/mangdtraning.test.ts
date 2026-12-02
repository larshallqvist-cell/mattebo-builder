import { describe, expect, test } from "bun:test";
import { facit, gradeTask, MODULES, parseFrac, parseNum, recordAnswer, resetArea, summarize, TASKS_PER_AREA, type Task } from "../src/lib/mangdtraning";
import { BANK } from "../supabase/functions/_shared/mangdtraningBank";

const ak6 = BANK.ak6;
const answer = (area: string, nr: number, ...a: string[]) => gradeTask(ak6[area][nr - 1], a).status;

describe("uppgiftsbanken", () => {
  test("60 uppgifter i vart och ett av de fyra områdena", () => {
    for (const a of MODULES[0].areas) expect(ak6[a.key]).toHaveLength(TASKS_PER_AREA);
  });
  test("facit för område 1 och 2 stämmer med PDF:en", () => {
    const f = (area: string, nr: number) => facit(ak6[area][nr - 1]);
    expect([1, 11, 28, 45, 50, 55].map((n) => f("brak_blandad", n))).toEqual(["2 3/4", "7/3", "113/12", "8", "11 7/8", "63/10"]);
    expect([9, 14, 22, 23, 28, 30].map((n) => f("brak_decimal", n))).toEqual(["0,15", "7/20", "6/5", "2 3/4", "5,35", "0,875"]);
    expect([3, 11, 39, 54].map((n) => f("forandringsfaktor", n))).toEqual(["21 000 kr", "Faktor 1,1", "500 kr", "104"]);
  });
  test("varje uppgift godkänner sitt eget facit", () => {
    for (const tasks of Object.values(ak6)) for (const t of tasks as Task[]) {
      const ans = t.parts.map((p) => p.kind === "choice" ? String(p.answer) : p.kind === "num" ? String(p.value).replace(".", ",") + (p.unit === "%" ? " %" : p.unit === "pe" ? " procentenheter" : "") : `${p.n}/${p.d}`);
      expect(["correct", "form"]).toContain(gradeTask(t, ans).status);
    }
  });
});

describe("självrättning", () => {
  test("blandad form och bråkform är likvärdiga när formen inte är bestämd", () => {
    const t: Task = { q: "", parts: [{ kind: "frac", n: 3, d: 2, form: "any" }] };
    for (const a of ["6/4", "1 1/2", "3/2", "1,5", "1.5"]) expect(gradeTask(t, [a]).status).toBe("correct");
    expect(gradeTask(t, ["1 1/4"]).status).toBe("wrong");
  });
  test("rätt värde i fel form ber om omskrivning", () => {
    expect(answer("brak_blandad", 1, "11/4")).toBe("form");
    expect(answer("brak_blandad", 1, "2 3/4")).toBe("correct");
    expect(answer("brak_blandad", 1, "2 6/8")).toBe("correct");
    expect(answer("brak_blandad", 11, "2 1/3")).toBe("form");
    expect(answer("brak_blandad", 11, "14/6")).toBe("correct");
    expect(answer("brak_decimal", 11, "6/10")).toBe("form");
    expect(answer("brak_decimal", 11, "3/5")).toBe("correct");
  });
  test("decimalkomma, punkt, mellanslag och enheter", () => {
    expect(answer("brak_decimal", 1, "0,5")).toBe("correct");
    expect(answer("brak_decimal", 1, ",5")).toBe("correct");
    expect(answer("brak_decimal", 1, "0.5")).toBe("correct");
    expect(answer("forandringsfaktor", 3, "21 000 kr")).toBe("correct");
    expect(answer("forandringsfaktor", 3, "21000")).toBe("correct");
    expect(answer("forandringsfaktor", 11, "1,10")).toBe("correct");
  });
  test("procent och procentenheter skiljs åt", () => {
    expect(answer("procent_enheter", 1, "1 procentenhet")).toBe("correct");
    expect(answer("procent_enheter", 1, "1 %")).toBe("wrong");
    expect(answer("procent_enheter", 1, "1")).toBe("form");
    expect(answer("procent_enheter", 2, "25%")).toBe("correct");
    expect(answer("procent_enheter", 15, "33,3 %")).toBe("correct");
    expect(answer("procent_enheter", 16, "5", "50")).toBe("correct");
    expect(answer("procent_enheter", 16, "5", "5")).toBe("wrong");
  });
  test("höjning eller sänkning väljs", () => {
    expect(answer("forandringsfaktor", 19, "0", "20")).toBe("correct");
    expect(answer("forandringsfaktor", 19, "1", "20")).toBe("wrong");
  });
  test("tolkning av inmatning", () => {
    expect(parseFrac("−1 1/2")?.value).toEqual({ n: -3, d: 2 });
    expect(parseFrac("3/0")).toBeNull();
    expect(parseNum("abc")).toBeNull();
    expect(parseNum("−3 p.e.")).toEqual({ value: -3, unit: "pe" });
  });
});

describe("framsteg och Börja om", () => {
  test("ett nytt försök ersätter bara det aktuella områdets resultat", () => {
    let p = recordAnswer({}, "brak_blandad", true, "2026-12-02T10:00:00Z");
    p = recordAnswer(p, "brak_blandad", false, "2026-12-02T10:01:00Z");
    p = recordAnswer(p, "brak_decimal", true, "2026-12-02T10:02:00Z");
    expect(summarize(p.brak_blandad)).toMatchObject({ done: 2, correct: 1, attempt: 1 });
    p = resetArea(p, "brak_blandad", "2026-12-02T11:00:00Z");
    expect(summarize(p.brak_blandad)).toMatchObject({ done: 0, correct: 0, attempt: 2 });
    expect(summarize(p.brak_decimal)).toMatchObject({ done: 1, correct: 1 });
  });
  test("området är klart efter 60 svar och tar inte emot fler", () => {
    let p = {};
    for (let i = 0; i < 61; i++) p = recordAnswer(p, "a", true, "2026-12-02T10:00:00Z");
    expect(summarize((p as Record<string, never>).a)).toMatchObject({ done: 60, finished: true });
  });
});
