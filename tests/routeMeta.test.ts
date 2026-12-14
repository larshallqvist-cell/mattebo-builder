import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import { canonicalUrl, routeMeta, ROUTE_META_PATHS, NOT_FOUND_META } from "../src/lib/routeMeta";

describe("sidornas titlar och beskrivningar", () => {
  test("varje sida i appen har en egen titel och beskrivning", () => {
    const app = readFileSync("src/App.tsx", "utf8");
    const paths = [...app.matchAll(/<Route path="([^"*]+)"/g)].map((m) => m[1]);
    expect(paths.length).toBeGreaterThan(10);
    for (const p of paths) expect(routeMeta(p)).not.toBe(NOT_FOUND_META);
    const titles = ROUTE_META_PATHS.map((p) => routeMeta(p).title), descriptions = ROUTE_META_PATHS.map((p) => routeMeta(p).description);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });
  test("adressen pekar på sidan själv, inte startsidan", () => {
    expect(canonicalUrl("/ak7/")).toBe("https://mattebo.com/ak7");
    expect(canonicalUrl("/")).toBe("https://mattebo.com/");
    expect(routeMeta("/finns-inte")).toBe(NOT_FOUND_META);
  });
});
