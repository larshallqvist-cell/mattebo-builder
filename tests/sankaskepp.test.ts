import { describe, expect, test } from "bun:test";
import { botShot, inRange, key, LEVELS, parseInt1, placeFleet, radarScan, resolveShot, roomCode, isRoomCode, fmtPt } from "../src/lib/sankaskepp";

describe("sänka skepp", () => {
  test("nivåernas rutnät", () => {
    expect([LEVELS[0].min, LEVELS[0].max]).toEqual([0, 10]);
    expect([LEVELS[1].min, LEVELS[1].max]).toEqual([-5, 5]);
    expect([LEVELS[2].min, LEVELS[2].max]).toEqual([-8, 8]);
  });
  test("läser in tal med minus", () => {
    expect(parseInt1("−3")).toBe(-3);
    expect(parseInt1(" 4 ")).toBe(4);
    expect(parseInt1("-0")).toBe(0);
    expect(parseInt1("3,5")).toBeNull();
    expect(parseInt1("")).toBeNull();
  });
  test("flottan ligger inom planen utan överlapp", () => {
    for (const l of LEVELS) for (let i = 0; i < 50; i++) {
      const ships = placeFleet(l);
      const cells = ships.flatMap((s) => s.cells);
      expect(cells.length).toBe(l.fleet.reduce((a, b) => a + b, 0));
      expect(new Set(cells.map(key)).size).toBe(cells.length);
      expect(cells.every((c) => inRange(l, c))).toBe(true);
    }
  });
  test("träff, sänkt och vinst", () => {
    const ships = [{ cells: [{ x: 1, y: 1 }, { x: 2, y: 1 }] }];
    expect(resolveShot(ships, new Set(), { x: 3, y: 1 }).hit).toBe(false);
    expect(resolveShot(ships, new Set(), { x: 1, y: 1 })).toEqual({ hit: true, sunk: null, all: false });
    const r = resolveShot(ships, new Set(["1,1"]), { x: 2, y: 1 });
    expect(r.sunk?.length).toBe(2); expect(r.all).toBe(true);
  });
  test("radar längs y = x", () => {
    const ships = [{ cells: [{ x: -2, y: -2 }, { x: -1, y: -2 }] }];
    expect(radarScan(ships, { kind: "diag" })).toEqual([{ x: -2, y: -2 }]);
    expect(radarScan(ships, { kind: "y", value: -2 }).length).toBe(2);
  });
  test("kaptenen skjuter aldrig två gånger på samma punkt och följer upp träffar", () => {
    const l = LEVELS[1]; const shots: Record<string, "hit" | "miss"> = {};
    for (let i = 0; i < 121; i++) { const p = botShot(l, shots, new Set()); expect(key(p) in shots).toBe(false); expect(inRange(l, p)).toBe(true); shots[key(p)] = "miss"; }
    const near = botShot(l, { "0,0": "hit" }, new Set());
    expect(Math.abs(near.x) + Math.abs(near.y)).toBe(1);
  });
  test("rumskod och visning", () => {
    expect(isRoomCode(roomCode())).toBe(true);
    expect(fmtPt({ x: -3, y: 4 })).toBe("(−3, 4)");
  });
});
