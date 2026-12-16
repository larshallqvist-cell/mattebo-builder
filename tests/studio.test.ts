import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  DEFAULT_SETTINGS, buildStandaloneHtml, buildStudioExport, initialViewerState, keyAction, parseDeck, parseSettings, parseStudioImport, stepLabel,
  presentationKey, splitConflicts, viewerReduce, countOutcomes, layoutTree, revealOf, treeLeaves, type StudioPresentation, type StudioSlide, type ViewerAction,
} from "../src/lib/studio";
import { l1 as withTrees } from "./fixtures/studio-tree-decks";

const fixture = readFileSync(new URL("./fixtures/studio-gamma-2-2.json", import.meta.url), "utf8");
const load = (): StudioPresentation[] => {
  const r = parseStudioImport(fixture);
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.presentations;
};
const withChange = (change: (data: any) => void) => {
  const data = JSON.parse(fixture);
  change(data);
  return parseStudioImport(JSON.stringify(data));
};

describe("import", () => {
  test("reads both Gamma 2.2 lessons with five slides each", () => {
    const [l1, l3] = load();
    expect([l1.grade, l1.chapter, l1.section, l1.lesson, l1.slides.length]).toEqual([6, 2, 2, 1, 5]);
    expect([l3.lesson, l3.slides.length]).toEqual([3, 5]);
    expect(l1.slides[1].answer).toEqual([{ type: "mixed", whole: "2", num: "1", den: "3" }]);
  });

  test("refuses invalid JSON, a missing format and another version", () => {
    expect(parseStudioImport("{nope").ok).toBe(false);
    expect(withChange((d) => delete d.format).ok).toBe(false);
    expect(withChange((d) => (d.version = 2)).ok).toBe(false);
  });

  test("refuses lessons outside grade 6–9, section 1–12 and lesson 1 or 3", () => {
    expect(withChange((d) => (d.presentations[0].grade = 5)).ok).toBe(false);
    expect(withChange((d) => (d.presentations[0].section = 13)).ok).toBe(false);
    expect(withChange((d) => (d.presentations[0].lesson = 2)).ok).toBe(false);
  });

  test("refuses HTML, scripts and unknown segment types", () => {
    expect(withChange((d) => (d.presentations[0].slides[0].question = "<b>Hej</b>")).ok).toBe(false);
    expect(withChange((d) => (d.presentations[0].slides[0].hint = [{ type: "text", text: "<script>alert(1)</script>" }])).ok).toBe(false);
    expect(withChange((d) => (d.presentations[0].slides[0].answer = [{ type: "html", html: "x" }])).ok).toBe(false);
  });

  test("refuses the same lesson twice in one file and oversized files", () => {
    expect(withChange((d) => (d.presentations[1].lesson = 1)).ok).toBe(false);
    expect(parseStudioImport(" ".repeat(1024 * 1024 + 1)).ok).toBe(false);
  });

  test("one bad lesson rejects the whole file", () => {
    const r = withChange((d) => (d.presentations[1].slides = []));
    expect(r.ok).toBe(false);
  });

  test("accepts plain text, a varying number of slides, a slide without hint, and powers", () => {
    const r = withChange((d) => {
      d.presentations[0].slides = [{ label: "Potens", question: ["Beräkna ", { type: "power", base: 2, exp: 3 }], steps: [], answer: "8" }];
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.presentations[0].slides[0].question[1]).toEqual({ type: "power", base: "2", exp: "3" });
      expect(r.presentations[0].slides[0].hint).toBeUndefined();
    }
  });

  test("an export can be imported again unchanged", () => {
    const first = load();
    const again = parseStudioImport(JSON.stringify(buildStudioExport(first)));
    expect(again.ok && again.presentations).toEqual(first);
  });

  test("lessons already in the library are reported as conflicts", () => {
    const all = load();
    const { fresh, conflicts } = splitConflicts(all, new Set([presentationKey(all[0])]));
    expect(fresh.map((p) => p.lesson)).toEqual([3]);
    expect(conflicts.map((p) => p.lesson)).toEqual([1]);
  });

  test("a stored deck with another version is not shown", () => {
    expect(parseDeck({ version: 1, slides: load()[0].slides })?.slides.length).toBe(5);
    expect(parseDeck({ version: 2, slides: load()[0].slides })).toBeNull();
  });
});

describe("viewer", () => {
  const slides = load()[0].slides;
  const run = (...actions: ViewerAction[]) => actions.reduce((s, a) => viewerReduce(s, a, slides), initialViewerState);

  test("starts on the first slide and stops at both ends", () => {
    expect(initialViewerState.index).toBe(0);
    expect(run("prev").index).toBe(0);
    expect(run("next", "next", "next", "next", "next", "next").index).toBe(4);
  });

  test("solution shows one step at a time and then the answer", () => {
    expect(run("solution")).toMatchObject({ steps: 1, answer: false });
    expect(run("solution", "solution")).toMatchObject({ steps: 2, answer: false });
    expect(run("solution", "solution", "solution")).toMatchObject({ steps: 2, answer: true });
  });

  test("steps are numbered only when a slide has several", () => {
    expect(stepLabel(0, 3)).toBe("Steg 1 av 3");
    expect(stepLabel(2, 3)).toBe("Steg 3 av 3");
    expect(stepLabel(0, 1)).toBe("");
  });

  test("hint, answer and blank board toggle, and a new slide starts covered", () => {
    expect(run("hint").hint).toBe(true);
    expect(run("hint", "hint").hint).toBe(false);
    expect(run("answer").answer).toBe(true);
    expect(run("blank").blank).toBe(true);
    expect(run("hint", "solution", "answer", "blank", "next")).toEqual({ ...initialViewerState, index: 1 });
  });

  test("keyboard shortcuts", () => {
    expect([" ", "ArrowRight", "ArrowLeft", "l", "S", "f", "B", "x", "Enter"].map(keyAction)).toEqual([
      "next", "next", "prev", "hint", "solution", "answer", "blank", null, null,
    ]);
  });

  test("whiteboard settings: 30 % free height by default, kept within 15–48 % and 2,5–5,5 vw", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(DEFAULT_SETTINGS).toEqual({ top: 30, size: 4.1 });
    expect(parseSettings('{"top":90,"size":1}')).toEqual({ top: 48, size: 2.5 });
    expect(parseSettings('{"h":"20","s":"3.3"}')).toEqual({ top: 20, size: 3.3 });
    expect(parseSettings("{broken")).toEqual(DEFAULT_SETTINGS);
  });
});

describe("standalone HTML export", () => {
  test("is self-contained: no external addresses, markup in the data stays text", () => {
    const p = load()[0];
    p.slides[0].question = [{ type: "text", text: "a < b & </script> c" }];
    const html = buildStandaloneHtml(p);
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).not.toMatch(/<link|<script src|@import/);
    expect(html.match(/<\/script>/g)?.length).toBe(1);
    expect(html).toContain("a &lt; b &amp; &lt;/script&gt; c".replace(/</g, "\\u003c"));
  });
});

describe("träddiagram", () => {
  const importSlides = (slides: unknown[]) => withChange((d) => (d.presentations[0].slides = slides));
  const base = () => JSON.parse(fixture).presentations[0].slides;
  const slides = (): StudioSlide[] => {
    const r = importSlides(withTrees(base()));
    if (!r.ok) throw new Error(r.errors.join("; "));
    return r.presentations[0].slides;
  };
  const clothes = () => slides()[5];

  test("klädexemplet: grön mössa stryker allt annat grönt, 8 av 12 klädval återstår", () => {
    const tree = clothes().tree!;
    expect(treeLeaves(tree.nodes)).toBe(11);
    expect(countOutcomes(tree.nodes)).toBe(8);
    expect(countOutcomes(tree.nodes[0].children)).toBe(2);
    expect(countOutcomes(tree.nodes[1].children)).toBe(6);
    expect(clothes().question[1]).toEqual({ type: "icon", icon: "hat", color: "green" });
  });

  test("Lösning visar trädet en nivå i taget, sedan stegen och sist facit", () => {
    const deck = slides();
    const at = (presses: number) => {
      let s = { ...initialViewerState, index: 5 };
      for (let i = 0; i < presses; i++) s = viewerReduce(s, "solution", deck);
      return { ...revealOf(deck[5], s.steps), answer: s.answer };
    };
    expect(at(0)).toEqual({ treeLevels: 0, textSteps: 0, answer: false });
    expect(at(2)).toEqual({ treeLevels: 2, textSteps: 0, answer: false });
    expect(at(4)).toEqual({ treeLevels: 3, textSteps: 1, answer: false });
    expect(at(6)).toEqual({ treeLevels: 3, textSteps: 3, answer: false });
    expect(at(7)).toEqual({ treeLevels: 3, textSteps: 3, answer: true });
  });

  test("show: question visar hela trädet direkt utan extra tryck", () => {
    const raw = withTrees(base());
    raw[0].tree.show = "question";
    const r = importSlides(raw);
    expect(r.ok && revealOf(r.presentations[0].slides[0], 0)).toEqual({ treeLevels: 2, textSteps: 0 });
  });

  test("varje förälder står mitt över sina grenar och inget hamnar utanför bilden", () => {
    const L = layoutTree(clothes().tree!);
    const leaves = L.nodes.filter((n) => n.level === 3).map((n) => n.x);
    expect(new Set(leaves).size).toBe(leaves.length);
    L.nodes.forEach((n) => expect(n.x > 0 && n.x < L.width && n.y < L.height).toBe(true));
    expect(L.nodes.filter((n) => n.blocked).length).toBe(3);
  });

  test("ogiltiga träd avvisas: okänd ikon eller färg, grenar under struken gren, för djupt, HTML", () => {
    const bad = (change: (tree: any) => void) => {
      const raw = withTrees(base());
      change(raw[5].tree);
      return importSlides(raw).ok;
    };
    expect(bad(() => {})).toBe(true);
    expect(bad((t) => (t.nodes[0].icon = "shoe"))).toBe(false);
    expect(bad((t) => (t.nodes[0].color = "#ff0000"))).toBe(false);
    expect(bad((t) => (t.nodes[0].children[0].children = [{ label: "x" }]))).toBe(false);
    expect(bad((t) => (t.nodes[0].label = "<b>Grön</b>"))).toBe(false);
    expect(bad((t) => (t.nodes = []))).toBe(false);
    expect(bad((t) => (t.show = "always"))).toBe(false);
    expect(bad((t) => { let n = t.nodes[1]; for (let i = 0; i < 4; i++) { n.children = [{ label: "a", children: [] }]; n = n.children[0]; } })).toBe(false);
  });

  test("exporten behåller trädet och den fristående filen ritar det utan externa adresser", () => {
    const p = { ...load()[0], slides: slides() };
    const again = parseStudioImport(JSON.stringify(buildStudioExport([p])));
    expect(again.ok && again.presentations[0].slides).toEqual(p.slides);
    const html = buildStandaloneHtml(p);
    expect(html).toContain("stroke-dasharray");
    expect(html).not.toMatch(/https?:\/\//);
    expect(html.match(/<\/script>/g)?.length).toBe(1);
  });
});

import { layoutTree as _layout } from "../src/lib/studio";
test("breda träd med korta etiketter ritas tätt så att texten förblir läsbar", () => {
  const perm = (items: string[], depth: number, used: string[] = []): any[] => items.filter((i) => !used.includes(i)).map((i) => ({ label: i, children: depth > 1 ? perm(items, depth - 1, [...used, i]) : [] }));
  const codes = _layout({ show: "solution", nodes: perm(["0", "1", "2", "3"], 3) });
  expect(codes.nodes.filter((n) => n.level === 3).length).toBe(24);
  expect(codes.width).toBeLessThan(1000);
  // A long label above several leaves must not widen every leaf, but still may not collide with its neighbour.
  const wide = _layout({ show: "solution", nodes: ["Jordgubbe", "Hallonsylt"].map((label) => ({ label, children: ["A", "B", "C"].map((l) => ({ label: l, children: [] })) })) });
  const [a, b] = wide.nodes.filter((n) => n.level === 1).sort((x, y) => x.x - y.x);
  expect(b.x - a.x).toBeGreaterThanOrEqual("Hallonsylt".length * 12 + 18);
  expect(wide.width).toBeLessThan(6 * 72);
});
