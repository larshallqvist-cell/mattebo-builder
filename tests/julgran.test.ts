import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { julgranSynlig } from "../src/lib/julgran";

describe("julgranen som startknapp till Det hemliga talet", () => {
  const gran = readFileSync("src/components/Julgran.tsx", "utf8");
  const klassida = readFileSync("src/components/ApocalypticGradePage.tsx", "utf8");

  test("granen pekar på aktiviteten", () => {
    expect(gran).toContain('to="/labbet/hemliga-talet"');
  });

  test("klassidornas header har granen", () => {
    expect(klassida).toContain("<Julgran");
  });

  test("konstanten och dess namn syns inte på klassidorna", () => {
    for (const src of [gran, klassida]) {
      expect(src).not.toMatch(/6174/);
      expect(src).not.toMatch(/kaprekar/i);
    }
  });
});

describe("julgranens tid på året", () => {
  test("den står fram hela december", () => {
    expect(julgranSynlig(new Date(2026, 11, 1))).toBe(true);
    expect(julgranSynlig(new Date(2026, 11, 16))).toBe(true);
    expect(julgranSynlig(new Date(2026, 11, 31))).toBe(true);
  });

  test("den står kvar till och med trettondedag jul", () => {
    expect(julgranSynlig(new Date(2027, 0, 1))).toBe(true);
    expect(julgranSynlig(new Date(2027, 0, 13))).toBe(true);
  });

  test("den är borta utanför julen", () => {
    expect(julgranSynlig(new Date(2027, 0, 14))).toBe(false);
    expect(julgranSynlig(new Date(2026, 10, 30))).toBe(false);
    expect(julgranSynlig(new Date(2026, 5, 15))).toBe(false);
  });
});
