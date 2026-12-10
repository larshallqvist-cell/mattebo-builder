import { describe, expect, test } from "bun:test";
import { PACKS } from "../supabase/functions/_shared/femSnabbaBank";
import { complete, gradePack, publicPack } from "../supabase/functions/_shared/femSnabba";
import { responseForRound } from "../src/lib/femSnabba";

describe("Fem snabba: svar hör till rätt omgång", () => {
  const old = { round_id: "old", score: 3 };
  const current = { round_id: "new", score: 4 };
  test("en ny obesvarad omgång blockeras inte av ett gammalt svar", () => {
    expect(responseForRound([old], "new", "old")).toBeNull();
  });
  test("en besvarad öppen omgång visar sitt eget svar", () => {
    expect(responseForRound([old, current], "new", "old")).toBe(current);
  });
  test("senaste stängda resultatet visas när ingen omgång är öppen", () => {
    expect(responseForRound([old], null, "old")).toBe(old);
  });
  test("utan omgång eller svar finns inget resultat", () => {
    expect(responseForRound([old], null, null)).toBeNull();
    expect(responseForRound([], "new", "old")).toBeNull();
  });
});

describe("Fem snabba: färdiga standardpaket", () => {
  test("kapitel 3 har ett paket för alla 25 delkapitel i Åk 6–9", () => {
    expect(PACKS.length).toBe(25);
    for (const [grade, count] of [[6, 7], [7, 6], [8, 6], [9, 6]]) expect(PACKS.filter((p) => p.grade === grade && p.chapter === 3).map((p) => p.section)).toEqual(Array.from({ length: count }, (_, i) => i + 1));
    expect(new Set(PACKS.map((p) => p.key)).size).toBe(25);
  });
  test("varje paket har fem frågor och fyra autorättade svar, medan förklaringen är lärarläst", () => {
    for (const pack of PACKS) {
      expect(pack.questions.length).toBe(5);
      const answers = pack.marking.map((m) => m.answer ?? "Min egen förklaring");
      const result = gradePack(pack, answers);
      expect(result.correct).toEqual([true, true, true, true, null]);
      expect(result.score).toBe(4);
      expect(result.total).toBe(4);
      expect(publicPack(pack)).not.toHaveProperty("marking");
      pack.questions.forEach((q, i) => {
        if (q.kind === "choice") expect(q.options).toContain(pack.marking[i].answer);
        if (q.kind === "match") expect(new Set(q.right).size).toBe(q.left?.length);
      });
    }
  });
  test("svensk decimalcomma, decimalpunkt och likvärdiga bråk accepteras", () => {
    const pack = PACKS.find((p) => p.key === "ak8-3-2-v1");
    if (!pack) throw new Error("Paket saknas");
    const answers = pack.marking.map((m) => m.answer ?? "Radien är hälften av diametern.");
    for (const answer of ["12,56", "12.560", "314/25"]) {
      answers[2] = answer;
      expect(gradePack(pack, answers).correct[2]).toBe(true);
    }
    answers[2] = "12,55";
    expect(gradePack(pack, answers).correct[2]).toBe(false);
  });
  test("tomma svar, fel alternativ och upprepade matchningar kan inte lämnas in", () => {
    const pack = PACKS[0];
    const answers = pack.marking.map((m) => m.answer ?? "En startavgift finns.");
    expect(() => gradePack(pack, answers.slice(0, 4))).toThrow();
    answers[4] = "   ";
    expect(() => gradePack(pack, answers)).toThrow();
    expect(complete(pack.questions[0], "Påhittat alternativ")).toBe(false);
    expect(complete(pack.questions[3], ["10 kr", "10 kr", "10 kr"])).toBe(false);
  });
  test("fel val och omkastad matchning rättas fel, inte nära nog", () => {
    const pack = PACKS[0];
    const answers = pack.marking.map((m) => m.answer ?? "Startavgiften bryter proportionaliteten.");
    answers[0] = "Värdet är alltid lika stort";
    answers[3] = ["50 kr", "30 kr", "10 kr"];
    expect(gradePack(pack, answers).correct).toEqual([false, true, true, false, null]);
  });
  test("en omgång innehåller exakt publicPackens frågor utan facit", () => {
    const pack = PACKS.find((p) => p.key === "ak6-3-1-v1");
    if (!pack) throw new Error("Paket saknas");
    const safe = publicPack(pack);
    const round = { id: "r1", grade: pack.grade, pack_key: pack.key, title: pack.title, questions: safe.questions, is_open: true, created_at: new Date().toISOString() };
    expect(round.questions).toEqual(pack.questions);
    expect(round.questions.length).toBe(5);
    expect(JSON.stringify(round)).not.toContain("marking");
    // Det autorättade korta svaret får inte finnas i frågan (siffran kan annars råka ingå i ett synligt svarsalternativ).
    const shortQuestion = JSON.stringify(round.questions.find((q) => q.kind === "short") ?? {});
    expect(shortQuestion).not.toContain(pack.marking[2].answer ?? "");
  });
  test("geometrins centrala räknefrågor har korrekta konkreta värden", () => {
    const expected: Record<string, string> = { "ak7-3-3-v1": "115", "ak7-3-4-v1": "70", "ak7-3-5-v1": "20", "ak7-3-6-v1": "12", "ak8-3-2-v1": "12.56", "ak8-3-3-v1": "24", "ak8-3-4-v1": "2.5", "ak8-3-5-v1": "24", "ak8-3-6-v1": "62.8" };
    for (const [key, answer] of Object.entries(expected)) expect(PACKS.find((p) => p.key === key)?.marking[2].answer).toBe(answer);
  });
});