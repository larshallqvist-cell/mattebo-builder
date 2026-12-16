import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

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
