import { describe, expect, test } from "bun:test";
import { LEVELS, SUBTOPICS, fr, plain, type Task } from "../src/lib/uppgiftsfabriken";
import { ROUND_LENGTH, checkAnswer, gradingOf, parseAnswer, trainable, trainingTask } from "../src/lib/uppgiftsfabriken/training";

const task = (o: Partial<Task>): Pick<Task, "answerValue" | "acceptable" | "exactForm" | "answerType"> => ({ acceptable: [], exactForm: false, answerType: "value", ...o });

describe("Uppgiftsfabriken – elevens träning", () => {
  test("läser tal med decimalkomma, bråk, blandad form, minus och enhet", () => {
    expect(parseAnswer("12")).toEqual(fr(12));
    expect(parseAnswer("0,75")).toEqual(fr(3, 4));
    expect(parseAnswer("0.75")).toEqual(fr(3, 4));
    expect(parseAnswer("3/4")).toEqual(fr(3, 4));
    expect(parseAnswer("2 3/4")).toEqual(fr(11, 4));
    expect(parseAnswer("−5")).toEqual(fr(-5));
    expect(parseAnswer("x = 7")).toEqual(fr(7));
    expect(parseAnswer("25 %")).toEqual(fr(25));
    expect(parseAnswer("1 250 kr")).toEqual(fr(1250));
    expect(parseAnswer("tre")).toBeNull();
    expect(parseAnswer("3/0")).toBeNull();
    expect(parseAnswer("")).toBeNull();
  });

  test("lika värde i annan form räknas som rätt, utom när uppgiften kräver en viss form", () => {
    const half = task({ answerValue: fr(1, 2), acceptable: ["1/2", "0,5"] });
    expect(checkAnswer(half, "2/4")).toBe("correct");
    expect(checkAnswer(half, "0,5")).toBe("correct");
    expect(checkAnswer(half, "0,6")).toBe("wrong");
    expect(checkAnswer(half, "hälften")).toBe("invalid");
    const simplified = task({ answerValue: fr(3, 4), acceptable: ["3/4"], exactForm: true });
    expect(checkAnswer(simplified, "3/4")).toBe("correct");
    expect(checkAnswer(simplified, "6/8")).toBe("form");
    expect(checkAnswer(simplified, "2/3")).toBe("wrong");
  });

  test("varje självrättad uppgift godkänner sitt eget facit och underkänner ett annat tal", () => {
    let auto = 0;
    for (const sub of SUBTOPICS) for (const level of LEVELS) for (let i = 0; i < 60; i++) {
      const t = trainingTask([sub], level, 9, i * 13 + 5);
      if (!t || gradingOf(t) !== "auto") continue;
      auto++;
      expect(checkAnswer(t, plain(t.answer))).toBe("correct");
      const v = t.answerValue!;
      expect(checkAnswer(t, `${v.n + v.d}/${v.d}`)).toBe("wrong");
    }
    expect(auto).toBeGreaterThan(1000);
  });

  test("resonemangsuppgifter rättas aldrig automatiskt", () => {
    for (const sub of SUBTOPICS) for (let i = 0; i < 40; i++) {
      const t = trainingTask([sub], "A", 9, i + 1)!;
      if (t.answerType === "reasoning") expect(gradingOf(t)).toBe("self");
    }
  });

  test("samma uppgift kommer inte två gånger i en runda, och bara delmoment för elevens årskurs används", () => {
    const subs = SUBTOPICS.filter((s) => s.area === "brak");
    const seen = new Set<string>();
    for (let i = 0; i < ROUND_LENGTH * 3; i++) {
      const t = trainingTask(subs, "E", 6, 1000 + i, seen)!;
      expect(seen.has(plain(t.text))).toBe(false);
      seen.add(plain(t.text));
      expect(SUBTOPICS.find((s) => s.id === t.subtopic)!.fromGrade).toBeLessThanOrEqual(6);
    }
    for (const l of LEVELS) expect(trainable(SUBTOPICS, l, 6).every((s) => s.fromGrade <= 6)).toBe(true);
    expect(trainingTask([], "E", 7, 1)).toBeNull();
  });
});
