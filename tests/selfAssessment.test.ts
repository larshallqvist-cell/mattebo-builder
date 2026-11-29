import { describe, expect, test } from "bun:test";
import { DEFAULT_QUESTIONS, SCALE, defaultQuestions, parseQuestions, resolveQuestions, summarize } from "../src/lib/selfAssessment";

describe("självskattning", () => {
  test("skalan har tre nivåer med lärarens formuleringar", () => {
    expect(SCALE.map((s) => s.value)).toEqual([1, 2, 3]);
    expect(SCALE.map((s) => s.label)).toEqual(["Nja, kanske med lite hjälp", "Ja, jag är ganska säker", "Jag känner mig helt säker"]);
  });

  test("kapitel 1 och 2 har frågor för alla fyra årskurser", () => {
    for (const g of [6, 7, 8, 9]) for (const c of [1, 2]) expect(DEFAULT_QUESTIONS[`${g}-${c}`]?.length).toBeGreaterThan(0);
    expect(defaultQuestions(6, 1, 5)).toHaveLength(5); // 1.6 Stora tal
    expect(defaultQuestions(6, 5, 0)).toEqual([]);
  });

  test("åk 7 kapitel 3–5 har fyra frågor i varje delkapitel", () => {
    const sections = { 3: 6, 4: 7, 5: 6 }; // 3.1–3.6, 4.1–4.7, 5.1–5.6
    for (const chapter of [3, 4, 5]) {
      const bank = DEFAULT_QUESTIONS[`7-${chapter}`];
      expect(bank?.length).toBe(sections[chapter]);
      bank.forEach((questions) => {
        expect(questions).toHaveLength(4);
        questions.forEach((q) => {
          expect(q.startsWith("Jag kan ")).toBe(true);
          expect(q.endsWith(".")).toBe(true);
        });
      });
    }
    expect(defaultQuestions(7, 3, 0)[1]).toContain("2,5 m");
    expect(defaultQuestions(7, 4, 6)).toHaveLength(4); // 4.7 Hur stor är delen
    expect(defaultQuestions(7, 5, 5)[3]).toContain("90°");
    expect(defaultQuestions(7, 6, 0)).toEqual([]);
  });

  test("åk 8 och åk 9 kapitel 3–5 har fyra frågor i varje delkapitel", () => {
    const sections: Record<string, number> = {
      "8-3": 6, "8-4": 8, "8-5": 4, // 3.1–3.6, 4.1–4.8, 5.1–5.4
      "9-3": 6, "9-4": 5, "9-5": 5, // 3.1–3.6, 4.1–4.5, 5.1–5.6 (5.5 saknas i datat)
    };
    for (const [key, count] of Object.entries(sections)) {
      const bank = DEFAULT_QUESTIONS[key];
      expect(bank?.length).toBe(count);
      bank.forEach((questions) => {
        expect(questions).toHaveLength(4);
        questions.forEach((q) => {
          expect(q.startsWith("Jag kan ")).toBe(true);
          expect(q.endsWith(".")).toBe(true);
        });
      });
    }
    expect(defaultQuestions(8, 3, 3)[1]).toContain("1 dm³");
    expect(defaultQuestions(8, 4, 7)).toHaveLength(4); // 4.8 Problemlösning med ekvationer
    expect(defaultQuestions(8, 5, 2)[0]).toContain("multiplikationsprincipen");
    expect(defaultQuestions(9, 3, 5)[2]).toContain("substitution");
    expect(defaultQuestions(9, 4, 4)[1]).toContain("hypotenusan");
    expect(defaultQuestions(9, 5, 4)[3]).toContain("motivera");
    expect(defaultQuestions(9, 6, 0)).toEqual([]);
  });

  test("lärarens frågor ersätter standard, tom lista faller tillbaka", () => {
    expect(resolveQuestions(["A", " "], ["X"])).toEqual(["A"]);
    expect(resolveQuestions([], ["X"])).toEqual(["X"]);
    expect(parseQuestions("- A\n\n• B\n")).toEqual(["A", "B"]);
  });

  test("summering räknar tre nivåer, matchar på frågetext och hoppar över gamla värden", () => {
    const s = summarize(["A", "B"], [
      { questions: ["A", "B"], ratings: [3, 0] },
      { questions: ["B"], ratings: [1] },
      { questions: ["A"], ratings: [4] },
    ]);
    expect(s[0].counts).toEqual([0, 0, 1]);
    expect(s[0].answered).toBe(1);
    expect(s[1].counts).toEqual([1, 0, 0]);
    expect(s[1].answered).toBe(1);
  });
});
