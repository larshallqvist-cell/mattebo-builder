import { describe, expect, test } from "bun:test";
import { restrictedGameAvailable, type RestrictedGame } from "../src/lib/restrictedGameAccess";

describe("selected games share server and page access rules", () => {
  for (const game of ["kistan", "geometrigymmet", "sannolikhet"] as RestrictedGame[]) {
    test(`${game}: off in every chapter denies access`, () => {
      const rows = [1, 2, 3, 4, 5].map((chapter) => ({ grade: 7, chapter, game_key: game, enabled: false }));
      expect(restrictedGameAvailable(game, 7, false, rows)).toBe(false);
      expect(restrictedGameAvailable(game, 7, false, rows.map((row) => row.chapter === 3 ? { ...row, enabled: true } : row))).toBe(true);
      expect(restrictedGameAvailable(game, 7, true, rows)).toBe(true);
    });
  }
  test("preserves defaults and non-student access", () => {
    expect(restrictedGameAvailable("kistan", 8)).toBe(false);
    expect(restrictedGameAvailable("kistan", 6)).toBe(true);
    expect(restrictedGameAvailable("geometrigymmet", 6)).toBe(false);
    expect(restrictedGameAvailable("geometrigymmet", 7)).toBe(true);
    expect(restrictedGameAvailable("sannolikhet", 9)).toBe(true);
    expect(restrictedGameAvailable("kistan", null)).toBe(true);
    expect(restrictedGameAvailable("geometrigymmet", 0)).toBe(true);
  });
});