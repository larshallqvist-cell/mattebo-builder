import { describe, expect, test } from "bun:test";
import { next } from "../src/features/talspel/tal.js";

const chain = (start: string, steps: number) => {
  const out = [start];
  for (let i = 0; i < steps; i++) out.push(next(out[out.length - 1]));
  return out;
};

describe("Det hemliga talet – räkneregeln", () => {
  test("största minus minsta, nollorna behålls", () => {
    expect(next("2111")).toBe("0999");
    expect(next("0999")).toBe("8991");
  });
  test("lärarens exempelkedja från 1004", () => {
    expect(chain("1004", 7)).toEqual(["1004", "4086", "8172", "7443", "3996", "6264", "4176", "6174"]);
  });
  test("alla tillåtna starttal når måltalet inom sju varv", () => {
    const dist = Array(8).fill(0);
    for (let i = 1000; i <= 9999; i++) {
      if (i % 1111 === 0) continue;
      let t = String(i), j = 0;
      while (t !== "6174") { j++; expect(j).toBeLessThanOrEqual(7); t = next(t); }
      dist[j]++;
    }
    expect(dist).toEqual([1, 356, 519, 2124, 1124, 1379, 1508, 1980]);
  });
});
