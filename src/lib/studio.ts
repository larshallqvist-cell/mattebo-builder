/**
 * Mattebo Studio: data format, import validation, viewer rules and the
 * standalone HTML export for teacher walkthroughs ("genomgångar").
 * Decks hold structured math segments only — never HTML or scripts.
 */

export const STUDIO_FORMAT = "mattebo-studio";
export const STUDIO_VERSION = 1;
export const STUDIO_LESSONS = [1, 3] as const;
export type StudioLesson = (typeof STUDIO_LESSONS)[number];
export const LESSON_LABEL: Record<StudioLesson, string> = {
  1: "Lektion 1 – Introduktion",
  3: "Lektion 3 – Repetition och fördjupning",
};

export const MAX_IMPORT_BYTES = 1024 * 1024;
export const MAX_PRESENTATIONS = 200;
export const MAX_SLIDES = 40;
export const MAX_STEPS = 12;
export const MAX_SEGMENTS = 60;
export const MAX_TEXT = 600;
export const MAX_TERM = 16;
export const MAX_TITLE = 120;
export const MAX_LABEL = 40;

export const MAX_TREE_DEPTH = 4;
export const MAX_TREE_NODES = 80;
export const MAX_TREE_LEAVES = 24;
export const MAX_TREE_LABEL = 14;

/** Small drawings for combinatorics: used inline in text and as nodes in tree diagrams. */
export const TREE_ICONS = ["hat", "shirt", "pants", "scarf"] as const;
export type TreeIcon = (typeof TREE_ICONS)[number];
export const TREE_COLORS = {
  green: "#2e9e5b", red: "#d9453d", blue: "#2f6fd6", yellow: "#f2c230", black: "#2b2b2f", white: "#ffffff",
  orange: "#ee8a2c", purple: "#8755c9", pink: "#ec7fb0", brown: "#8a5a3c", gray: "#9aa4b1",
} as const;
export type TreeColor = keyof typeof TREE_COLORS;
const ICON_NAME: Record<TreeIcon, string> = { hat: "mössa", shirt: "tröja", pants: "byxor", scarf: "halsduk" };
const COLOR_NAME: Record<TreeColor, string> = {
  green: "grön", red: "röd", blue: "blå", yellow: "gul", black: "svart", white: "vit", orange: "orange", purple: "lila", pink: "rosa", brown: "brun", gray: "grå",
};
/** Each icon is drawn in a 40 × 40 box. */
export const TREE_ICON_PATHS: Record<TreeIcon, string[]> = {
  hat: ["M6 28Q6 10 20 10Q34 10 34 28Z", "M4 27h32v8H4Z", "M16 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z"],
  shirt: ["M13 6L4 12L8 20L12 17L12 36L28 36L28 17L32 20L36 12L27 6Q20 12 13 6Z"],
  pants: ["M10 5L30 5L33 37L23 37L20 16L17 37L7 37Z"],
  scarf: ["M13 16L21 17L18 31L11 29Z", "M23 15L32 18L30 38L22 36Z", "M6 9Q20 1 34 9L33 18Q20 11 7 18Z"],
};
export const iconFill = (color?: TreeColor) => (color ? TREE_COLORS[color] : "#cfdcea");
export const iconName = (icon: TreeIcon, color?: TreeColor) => (color ? `${COLOR_NAME[color]} ${ICON_NAME[icon]}` : ICON_NAME[icon]);

export interface TreeNode {
  label: string;
  icon?: TreeIcon;
  color?: TreeColor;
  /** A branch that is not allowed: drawn crossed out, and it has no children. */
  blocked?: boolean;
  children: TreeNode[];
}
export interface StudioTree {
  /** "solution": one level per press on Lösning (S). "question": the whole tree is shown from the start. */
  show: "question" | "solution";
  levels?: string[];
  nodes: TreeNode[];
}

export type Segment =
  | { type: "text"; text: string }
  | { type: "icon"; icon: TreeIcon; color?: TreeColor }
  | { type: "fraction"; num: string; den: string }
  | { type: "mixed"; whole: string; num: string; den: string }
  | { type: "power"; base: string; exp: string };
export type Rich = Segment[];

export interface StudioSlide {
  label: string;
  question: Rich;
  hint?: Rich;
  tree?: StudioTree;
  steps: Rich[];
  answer: Rich;
}

export interface StudioDeck {
  version: number;
  slides: StudioSlide[];
}

export interface StudioPresentation {
  grade: number;
  chapter: number;
  section: number;
  lesson: StudioLesson;
  title: string;
  slides: StudioSlide[];
}

export const presentationKey = (p: { grade: number; chapter: number; section: number; lesson: number }) =>
  `${p.grade}-${p.chapter}-${p.section}-${p.lesson}`;

export const describePresentation = (p: { grade: number; chapter: number; section: number; lesson: number }) =>
  `Åk ${p.grade} · ${p.chapter}.${p.section} · Lektion ${p.lesson}`;

// ---------- Tree diagrams ----------

export const treeDepth = (nodes: TreeNode[]): number => (nodes.length ? 1 + Math.max(...nodes.map((n) => treeDepth(n.children))) : 0);
/** Slots along the bottom of the drawing, struck branches included. */
export const treeLeaves = (nodes: TreeNode[]): number => nodes.reduce((sum, n) => sum + (n.children.length ? treeLeaves(n.children) : 1), 0);
/** Allowed outcomes: branch ends that are not struck. */
export const countOutcomes = (nodes: TreeNode[]): number =>
  nodes.reduce((sum, n) => sum + (n.blocked ? 0 : n.children.length ? countOutcomes(n.children) : 1), 0);

export interface LaidNode { x: number; y: number; level: number; label: string; icon?: TreeIcon; color?: TreeColor; blocked: boolean }
export interface LaidEdge { x1: number; y1: number; x2: number; y2: number; level: number; blocked: boolean }
export interface TreeLayout { width: number; height: number; depth: number; root: { x: number; y: number }; nodes: LaidNode[]; edges: LaidEdge[]; levels: { y: number; label: string; level: number }[] }

const LEVEL_HEIGHT = 100;
/** Top-down layout: leaves side by side, each parent centred over its branches. */
export const layoutTree = (tree: StudioTree): TreeLayout => {
  const nodes: LaidNode[] = [];
  const edges: LaidEdge[] = [];
  // A leaf slot is only as wide as the labels need: a wide label higher up is shared by
  // all leaves below it, so broad trees with short labels stay large enough to read.
  let unit = 40;
  const measure = (list: TreeNode[]) => list.forEach((n) => {
    const own = n.icon ? Math.max(46, n.label.length * 8 + 14) : n.label.length * 12 + 18;
    unit = Math.max(unit, own / (n.children.length ? treeLeaves(n.children) : 1));
    measure(n.children);
  });
  measure(tree.nodes);
  const heads = (tree.levels ?? []).filter(Boolean);
  const margin = heads.length ? 18 + Math.max(...heads.map((h) => h.length)) * 9 : 10;
  const yOf = (level: number) => level * LEVEL_HEIGHT - 20;
  let leaf = 0;
  const place = (n: TreeNode, level: number): LaidNode => {
    const kids = n.children.map((child) => place(child, level + 1));
    const x = kids.length ? (kids[0].x + kids[kids.length - 1].x) / 2 : margin + (leaf++ + 0.5) * unit;
    const node: LaidNode = { x, y: yOf(level), level, label: n.label, icon: n.icon, color: n.color, blocked: Boolean(n.blocked) };
    nodes.push(node);
    kids.forEach((k) => edges.push({ x1: x, y1: node.y + (node.icon ? 44 : 16), x2: k.x, y2: k.y - (k.icon ? 26 : 22), level: k.level, blocked: k.blocked }));
    return node;
  };
  const top = tree.nodes.map((n) => place(n, 1));
  const root = { x: top.length ? (top[0].x + top[top.length - 1].x) / 2 : margin, y: 12 };
  top.forEach((k) => edges.push({ x1: root.x, y1: root.y, x2: k.x, y2: k.y - (k.icon ? 26 : 22), level: 1, blocked: k.blocked }));
  const depth = treeDepth(tree.nodes);
  return {
    width: margin + leaf * unit + 8, height: yOf(depth) + 48, depth, root, nodes, edges,
    levels: (tree.levels ?? []).slice(0, depth).map((label, i) => ({ y: yOf(i + 1), label, level: i + 1 })).filter((l) => l.label),
  };
};

/** How many presses on Lösning (S) the tree takes before the written steps start. */
export const treeRevealSteps = (slide: StudioSlide) => (slide.tree && slide.tree.show === "solution" ? treeDepth(slide.tree.nodes) : 0);
export const revealOf = (slide: StudioSlide, steps: number) => {
  const own = treeRevealSteps(slide);
  return { treeLevels: slide.tree ? (own ? Math.min(steps, own) : treeDepth(slide.tree.nodes)) : 0, textSteps: Math.max(0, steps - own) };
};

/** "Steg 2 av 3" above a written solution step; nothing when the slide has a single step. */
export const stepLabel = (index: number, total: number) => (total > 1 ? `Steg ${index + 1} av ${total}` : "");

// ---------- Validation ----------

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
/** Anything that looks like markup is refused: decks are data, not HTML. */
const looksLikeHtml = (s: string) => /<\/?[a-z!][^>]*>|<script|javascript:/i.test(s);

class Collector {
  errors: string[] = [];
  add(where: string, message: string) {
    if (this.errors.length < 25) this.errors.push(`${where}: ${message}`);
  }
}

const cleanText = (v: unknown, max: number, where: string, c: Collector, allowEmpty = false): string | null => {
  if (typeof v !== "string") return c.add(where, "ska vara text"), null;
  if (v.length > max) return c.add(where, `är för lång (max ${max} tecken)`), null;
  if (!allowEmpty && !v.trim()) return c.add(where, "får inte vara tom"), null;
  if (looksLikeHtml(v)) return c.add(where, "får inte innehålla HTML eller skript"), null;
  return v;
};

const term = (v: unknown, where: string, c: Collector): string | null => {
  if (typeof v === "number" && Number.isFinite(v)) return String(v).replace(".", ",");
  const s = cleanText(v, MAX_TERM, where, c);
  return s == null ? null : s.trim();
};

const parseLook = (raw: Record<string, unknown>, at: string, c: Collector): { icon?: TreeIcon; color?: TreeColor } | null => {
  const look: { icon?: TreeIcon; color?: TreeColor } = {};
  if (raw.icon != null) {
    if (!(TREE_ICONS as readonly unknown[]).includes(raw.icon)) return c.add(at, `okänd icon (tillåtna: ${TREE_ICONS.join(", ")})`), null;
    look.icon = raw.icon as TreeIcon;
  }
  if (raw.color != null) {
    if (typeof raw.color !== "string" || !Object.prototype.hasOwnProperty.call(TREE_COLORS, raw.color)) {
      return c.add(at, `okänd color (tillåtna: ${Object.keys(TREE_COLORS).join(", ")})`), null;
    }
    look.color = raw.color as TreeColor;
  }
  return look;
};

const parseTree = (v: unknown, where: string, c: Collector): StudioTree | null => {
  if (!isObject(v)) return c.add(where, "ska vara ett objekt"), null;
  const before = c.errors.length;
  let count = 0;
  const walk = (list: unknown, depth: number, at: string): TreeNode[] => {
    if (!Array.isArray(list)) return c.add(at, "ska vara en lista med grenar"), [];
    if (depth > MAX_TREE_DEPTH) return c.add(at, `har för många nivåer (max ${MAX_TREE_DEPTH})`), [];
    return list.map((raw, i) => {
      const here = `${at}, gren ${i + 1}`;
      count++;
      if (!isObject(raw)) return c.add(here, "ska vara ett objekt"), { label: "", children: [] };
      const label = cleanText(raw.label, MAX_TREE_LABEL, `${here} (label)`, c) ?? "";
      const look = parseLook(raw, here, c) ?? {};
      if (raw.blocked != null && typeof raw.blocked !== "boolean") c.add(here, "blocked ska vara true eller false");
      const blocked = raw.blocked === true;
      if (blocked && Array.isArray(raw.children) && raw.children.length) c.add(here, "en struken gren (blocked) får inte ha egna grenar");
      const children = blocked || raw.children == null ? [] : walk(raw.children, depth + 1, here);
      return { label: label.trim(), ...look, ...(blocked ? { blocked } : {}), children };
    });
  };
  const nodes = walk(v.nodes, 1, where);
  if (Array.isArray(v.nodes) && nodes.length === 0) c.add(where, "ska ha minst en gren");
  if (count > MAX_TREE_NODES) c.add(where, `har för många grenar (max ${MAX_TREE_NODES})`);
  if (treeLeaves(nodes) > MAX_TREE_LEAVES) c.add(where, `är för brett (max ${MAX_TREE_LEAVES} grenar längst ned)`);
  if (v.show != null && v.show !== "question" && v.show !== "solution") c.add(where, 'show ska vara "question" eller "solution"');
  let levels: string[] | undefined;
  if (v.levels != null) {
    if (!Array.isArray(v.levels) || v.levels.length > MAX_TREE_DEPTH) c.add(`${where} (levels)`, `ska vara en lista med högst ${MAX_TREE_DEPTH} rubriker`);
    else levels = v.levels.map((l, i) => (cleanText(l, MAX_TREE_LABEL, `${where} (levels ${i + 1})`, c) ?? "").trim());
  }
  if (c.errors.length > before || (before >= 25 && count === 0)) return null;
  return { show: v.show === "question" ? "question" : "solution", ...(levels ? { levels } : {}), nodes };
};

const parseRich = (v: unknown, where: string, c: Collector): Rich | null => {
  const list = typeof v === "string" ? [{ type: "text", text: v }] : v;
  if (!Array.isArray(list)) return c.add(where, "ska vara text eller en lista med segment"), null;
  if (list.length === 0) return c.add(where, "får inte vara tom"), null;
  if (list.length > MAX_SEGMENTS) return c.add(where, `har för många segment (max ${MAX_SEGMENTS})`), null;
  const out: Rich = [];
  list.forEach((raw, i) => {
    const at = `${where}, segment ${i + 1}`;
    if (typeof raw === "string") {
      const text = cleanText(raw, MAX_TEXT, at, c, true);
      if (text != null) out.push({ type: "text", text });
      return;
    }
    if (!isObject(raw)) return c.add(at, "ska vara ett segment");
    if (raw.type === "text") {
      const text = cleanText(raw.text, MAX_TEXT, at, c, true);
      if (text != null) out.push({ type: "text", text });
    } else if (raw.type === "fraction") {
      const num = term(raw.num, `${at} (täljare)`, c);
      const den = term(raw.den, `${at} (nämnare)`, c);
      if (num != null && den != null) out.push({ type: "fraction", num, den });
    } else if (raw.type === "mixed") {
      const whole = term(raw.whole, `${at} (heltal)`, c);
      const num = term(raw.num, `${at} (täljare)`, c);
      const den = term(raw.den, `${at} (nämnare)`, c);
      if (whole != null && num != null && den != null) out.push({ type: "mixed", whole, num, den });
    } else if (raw.type === "power") {
      const base = term(raw.base, `${at} (bas)`, c);
      const exp = term(raw.exp, `${at} (exponent)`, c);
      if (base != null && exp != null) out.push({ type: "power", base, exp });
    } else if (raw.type === "icon") {
      const look = parseLook(raw, at, c);
      if (look && look.icon) out.push(look.color ? { type: "icon", icon: look.icon, color: look.color } : { type: "icon", icon: look.icon });
      else if (look) c.add(at, "saknar icon");
    } else {
      c.add(at, `okänd typ "${String(raw.type).slice(0, 20)}" (tillåtna: text, fraction, mixed, power, icon)`);
    }
  });
  return out.length === list.length ? out : null;
};

const parseSlides = (v: unknown, where: string, c: Collector): StudioSlide[] | null => {
  if (!Array.isArray(v) || v.length === 0) return c.add(where, "ska ha minst en bild"), null;
  if (v.length > MAX_SLIDES) return c.add(where, `har för många bilder (max ${MAX_SLIDES})`), null;
  const slides: StudioSlide[] = [];
  v.forEach((raw, i) => {
    const at = `${where}, bild ${i + 1}`;
    if (!isObject(raw)) return c.add(at, "ska vara ett objekt");
    const label = cleanText(raw.label, MAX_LABEL, `${at} (etikett)`, c);
    const question = parseRich(raw.question, `${at} (fråga)`, c);
    const answer = parseRich(raw.answer, `${at} (facit)`, c);
    const hint = raw.hint == null || raw.hint === "" ? undefined : parseRich(raw.hint, `${at} (ledtråd)`, c);
    const tree = raw.tree == null ? undefined : parseTree(raw.tree, `${at} (träddiagram)`, c);
    const rawSteps = raw.steps ?? [];
    let steps: Rich[] | null = null;
    if (!Array.isArray(rawSteps)) c.add(`${at} (lösningssteg)`, "ska vara en lista");
    else if (rawSteps.length > MAX_STEPS) c.add(`${at} (lösningssteg)`, `har för många steg (max ${MAX_STEPS})`);
    else {
      const parsed = rawSteps.map((s, j) => parseRich(s, `${at}, steg ${j + 1}`, c));
      if (parsed.every((s) => s != null)) steps = parsed as Rich[];
    }
    if (label != null && question && answer && steps && hint !== null && tree !== null) {
      slides.push({ label: label.trim(), question, ...(hint ? { hint } : {}), ...(tree ? { tree } : {}), steps, answer });
    }
  });
  return slides.length === v.length ? slides : null;
};

const intIn = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

/** Reads the deck stored in the database; null when it is not a deck this version can show. */
export const parseDeck = (data: unknown): StudioDeck | null => {
  if (!isObject(data) || data.version !== STUDIO_VERSION) return null;
  const slides = parseSlides(data.slides, "Lektionen", new Collector());
  return slides ? { version: STUDIO_VERSION, slides } : null;
};

export type ImportResult = { ok: true; presentations: StudioPresentation[] } | { ok: false; errors: string[] };

/** Validates a whole import file. Nothing is accepted unless every lesson in it is valid. */
export const parseStudioImport = (text: string): ImportResult => {
  if (new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) return { ok: false, errors: ["Filen är för stor (max 1 MB)."] };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, errors: ["Filen är inte giltig JSON."] };
  }
  if (!isObject(data) || data.format !== STUDIO_FORMAT) return { ok: false, errors: [`Filen saknar "format": "${STUDIO_FORMAT}".`] };
  if (data.version !== STUDIO_VERSION) {
    return { ok: false, errors: [`Filen har version ${JSON.stringify(data.version) ?? "saknas"}, men Mattebo Studio läser version ${STUDIO_VERSION}.`] };
  }
  const list = data.presentations;
  if (!Array.isArray(list) || list.length === 0) return { ok: false, errors: ["Filen innehåller inga lektioner."] };
  if (list.length > MAX_PRESENTATIONS) return { ok: false, errors: [`Filen har för många lektioner (max ${MAX_PRESENTATIONS}).`] };

  const c = new Collector();
  const seen = new Set<string>();
  const presentations: StudioPresentation[] = [];
  list.forEach((raw, i) => {
    const at = `Lektion ${i + 1}`;
    if (!isObject(raw)) return c.add(at, "ska vara ett objekt");
    let valid = true;
    if (!intIn(raw.grade, 6, 9)) (valid = false), c.add(at, "grade ska vara 6–9");
    if (!intIn(raw.chapter, 1, 20)) (valid = false), c.add(at, "chapter ska vara ett positivt heltal");
    if (!intIn(raw.section, 1, 12)) (valid = false), c.add(at, "section ska vara 1–12");
    if (raw.lesson !== 1 && raw.lesson !== 3) (valid = false), c.add(at, "lesson ska vara 1 eller 3");
    const title = cleanText(raw.title, MAX_TITLE, `${at} (titel)`, c);
    const slides = parseSlides(raw.slides, at, c);
    if (!valid || title == null || !slides) return;
    const p: StudioPresentation = {
      grade: raw.grade as number,
      chapter: raw.chapter as number,
      section: raw.section as number,
      lesson: raw.lesson as StudioLesson,
      title: title.trim(),
      slides,
    };
    const key = presentationKey(p);
    if (seen.has(key)) return c.add(at, `${describePresentation(p)} finns två gånger i filen`);
    seen.add(key);
    presentations.push(p);
  });
  return c.errors.length ? { ok: false, errors: c.errors } : { ok: true, presentations };
};

/** The library in the same format the import reads. */
export const buildStudioExport = (presentations: StudioPresentation[]) => ({
  format: STUDIO_FORMAT,
  version: STUDIO_VERSION,
  presentations: [...presentations]
    .sort((a, b) => a.grade - b.grade || a.chapter - b.chapter || a.section - b.section || a.lesson - b.lesson)
    .map(({ grade, chapter, section, lesson, title, slides }) => ({ grade, chapter, section, lesson, title, slides })),
});

/** Splits an import into new lessons and lessons that would replace stored ones. */
export const splitConflicts = (incoming: StudioPresentation[], existingKeys: Set<string>) => ({
  fresh: incoming.filter((p) => !existingKeys.has(presentationKey(p))),
  conflicts: incoming.filter((p) => existingKeys.has(presentationKey(p))),
});

// ---------- Viewer rules ----------

export interface ViewerState {
  index: number;
  hint: boolean;
  steps: number;
  answer: boolean;
  blank: boolean;
}
export type ViewerAction = "next" | "prev" | "hint" | "solution" | "answer" | "blank";

export const initialViewerState: ViewerState = { index: 0, hint: false, steps: 0, answer: false, blank: false };

/** One teacher action on the deck. Movement stops at the first and last slide. */
export const viewerReduce = (state: ViewerState, action: ViewerAction, slides: StudioSlide[]): ViewerState => {
  const slide = slides[state.index];
  if (!slide) return initialViewerState;
  switch (action) {
    case "next":
      return state.index >= slides.length - 1 ? state : { ...initialViewerState, index: state.index + 1 };
    case "prev":
      return state.index <= 0 ? state : { ...initialViewerState, index: state.index - 1 };
    case "hint":
      return slide.hint ? { ...state, hint: !state.hint } : state;
    case "solution":
      return state.steps < treeRevealSteps(slide) + slide.steps.length ? { ...state, steps: state.steps + 1 } : { ...state, answer: true };
    case "answer":
      return { ...state, answer: !state.answer };
    case "blank":
      return { ...state, blank: !state.blank };
  }
};

/** Keyboard shortcut → action; null for keys the viewer leaves alone. */
export const keyAction = (key: string): ViewerAction | null => {
  const k = key.toLowerCase();
  if (k === " " || k === "arrowright") return "next";
  if (k === "arrowleft") return "prev";
  if (k === "l") return "hint";
  if (k === "s") return "solution";
  if (k === "f") return "answer";
  if (k === "b") return "blank";
  return null;
};

// ---------- Whiteboard settings (per device) ----------

export const SETTINGS_KEY = "matteboStudioSettings";
export const TOP = { min: 15, max: 48, default: 30 };
export const SIZE = { min: 2.5, max: 5.5, default: 4.1, step: 0.1 };
export interface StudioSettings {
  top: number;
  size: number;
}
export const DEFAULT_SETTINGS: StudioSettings = { top: TOP.default, size: SIZE.default };

const clamp = (v: unknown, range: { min: number; max: number; default: number }) => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? Math.min(range.max, Math.max(range.min, n)) : range.default;
};

export const parseSettings = (raw: string | null): StudioSettings => {
  try {
    const p = JSON.parse(raw ?? "null");
    if (!isObject(p)) return DEFAULT_SETTINGS;
    return { top: Math.round(clamp(p.top ?? p.h, TOP)), size: Math.round(clamp(p.size ?? p.s, SIZE) * 10) / 10 };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

// ---------- Standalone HTML export (works offline, no student data) ----------

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] as string);

const fracHtml = (num: string, den: string) =>
  `<span class="frac" role="img" aria-label="${esc(num)} genom ${esc(den)}"><span>${esc(num)}</span><span>${esc(den)}</span></span>`;

const iconPaths = (icon: TreeIcon, color?: TreeColor) =>
  TREE_ICON_PATHS[icon].map((d) => `<path d="${d}" fill="${iconFill(color)}" stroke="#0f2c59" stroke-width="1.6" stroke-linejoin="round"/>`).join("");

/** The tree as an SVG string for the offline export; every element carries its level in data-l. */
export const treeToSvg = (tree: StudioTree): string => {
  const L = layoutTree(tree);
  const n = (v: number) => String(Math.round(v * 10) / 10);
  const parts = [`<circle cx="${n(L.root.x)}" cy="${L.root.y}" r="5" fill="#0f2c59" data-l="1"/>`];
  L.levels.forEach((h) => parts.push(`<text x="0" y="${h.y + 5}" font-size="15" font-weight="700" fill="#5b6b80" data-l="${h.level}">${esc(h.label)}</text>`));
  L.edges.forEach((e) => parts.push(
    `<line x1="${n(e.x1)}" y1="${e.y1}" x2="${n(e.x2)}" y2="${e.y2}" stroke="${e.blocked ? "#d9453d" : "#7b8aa0"}" stroke-width="2"${e.blocked ? ' stroke-dasharray="5 4"' : ""} data-l="${e.level}"/>`,
  ));
  L.nodes.forEach((nd) => {
    const body = nd.icon
      ? `<g transform="translate(${n(nd.x - 20)} ${nd.y - 20})">${iconPaths(nd.icon, nd.color)}</g><text x="${n(nd.x)}" y="${nd.y + 37}" font-size="14" text-anchor="middle" fill="#1d1d1f">${esc(nd.label)}</text>`
      : `<text x="${n(nd.x)}" y="${nd.y + 7}" font-size="21" font-weight="700" text-anchor="middle" fill="#0f2c59">${esc(nd.label)}</text>`;
    const cross = nd.blocked
      ? `<path d="M${n(nd.x - 17)} ${nd.y - 17}L${n(nd.x + 17)} ${nd.y + 17}M${n(nd.x + 17)} ${nd.y - 17}L${n(nd.x - 17)} ${nd.y + 17}" stroke="#d9453d" stroke-width="3.5" stroke-linecap="round"/>`
      : "";
    parts.push(`<g data-l="${nd.level}"><g${nd.blocked ? ' opacity=".55"' : ""}>${body}</g>${cross}</g>`);
  });
  return `<svg class="tree" viewBox="0 0 ${n(L.width)} ${L.height}" style="aspect-ratio:${n(L.width)}/${L.height};width:min(100%,${n((42 * L.width) / L.height)}vh)" role="img" aria-label="Träddiagram">${parts.join("")}</svg>`;
};

export const richToHtml = (rich: Rich): string =>
  rich
    .map((s) => {
      if (s.type === "text") return esc(s.text);
      if (s.type === "icon") return `<svg class="ico" viewBox="0 0 40 40" role="img" aria-label="${esc(iconName(s.icon, s.color))}">${iconPaths(s.icon, s.color)}</svg>`;
      if (s.type === "fraction") return fracHtml(s.num, s.den);
      if (s.type === "mixed") return `<span class="mixed">${esc(s.whole)}${fracHtml(s.num, s.den)}</span>`;
      return `<span class="power">${esc(s.base)}<sup>${esc(s.exp)}</sup></span>`;
    })
    .join("");

const EXPORT_CSS = `:root{--top:30vh;--math:clamp(24px,4.1vw,80px);--navy:#0f2c59}*{box-sizing:border-box}body{margin:0;background:#f5f5f7;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif}button,input{font:inherit}button{cursor:pointer;border:0;border-radius:10px;padding:.45em .7em;background:#e6edf4;color:var(--navy);font-weight:600;font-size:clamp(11px,1vw,16px);touch-action:manipulation}button:focus-visible{outline:3px solid #0066cc}button:disabled{opacity:.35;cursor:default}[hidden]{display:none!important}.viewer{height:100vh;height:100dvh;overflow:hidden;position:relative;padding:var(--top) 4vw 0}.head{height:10vh;display:flex;flex-direction:column;justify-content:center;gap:4px;color:var(--navy)}.eyebrow{font-size:clamp(12px,1.3vw,20px);letter-spacing:.12em;font-weight:700;text-transform:uppercase}.head h1{font-size:clamp(22px,3vw,48px);margin:0;line-height:1.1}.stage{position:relative;height:calc(100vh - var(--top) - 18vh);height:calc(100dvh - var(--top) - 18vh)}.card{position:absolute;inset:0;background:#fff;border:1px solid #d2d2d7;border-radius:22px;box-shadow:0 10px 35px #0f2c5909;overflow:auto;padding:clamp(16px,2.4vw,36px);padding-right:46%}.card.fade{animation:appear .9s ease both}@keyframes appear{from{opacity:0}to{opacity:1}}.number{color:#0066cc;text-transform:uppercase;letter-spacing:.08em;font-size:clamp(12px,1.2vw,18px);font-weight:700;margin-bottom:2vh}.question{font-size:var(--math);font-weight:500;line-height:1.35;overflow-wrap:break-word}.frac{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.05;font-size:.86em;margin:0 .12em;min-width:.75em}.frac>span:first-child{border-bottom:.055em solid currentColor;padding:0 .13em .07em}.frac>span:last-child{padding:.07em .13em 0}.mixed,.power{white-space:nowrap}.ico{display:inline-block;width:1.05em;height:1.05em;vertical-align:-.18em;margin:0 .04em}.tree{display:block;margin-top:1.5vh;font-family:inherit}.hastree .question{font-size:calc(var(--math)*.52)}.hastree .reveal{font-size:clamp(15px,1.7vw,24px);margin-top:1.2vh}.hastree .reveal p{margin:.3em 0}@media(min-width:701px){.card.hastree{padding-right:clamp(16px,2.4vw,36px);display:grid;grid-template-columns:44% 1fr;grid-template-rows:auto auto 1fr;column-gap:2vw}.hastree>*{grid-column:1;min-width:0}.hastree>#tree{grid-column:2;grid-row:1/span 3}.hastree .tree{margin:0 auto}}.power sup{font-size:.6em}.reveal{margin-top:2vh;font-size:clamp(16px,2vw,28px);line-height:1.45;color:#34465e}.reveal p{margin:.5em 0}.solving:not(.hastree) .question{font-size:calc(var(--math)*.55);position:sticky;top:0;z-index:1;background:#fff;padding:.25em 0 .3em;box-shadow:0 .5em .5em -.3em #fff}.stepno{display:inline-block;margin-right:.7em;font-size:.62em;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#0066cc;vertical-align:.12em;white-space:nowrap}.hint{background:#f0f3f6;border-radius:10px;padding:.6em}.answer{color:#175b49;font-weight:700}.controls{height:8vh;display:flex;align-items:center;gap:7px;flex-wrap:wrap}.spacer{flex:1}.settings{position:fixed;z-index:5;right:4vw;bottom:9vh;width:min(330px,90vw);padding:20px;background:#fff;border:1px solid #cbd5e1;border-radius:16px;box-shadow:0 10px 40px #0002}.settings label{display:block;margin:12px 0}.settings input{width:100%}.blank{background:#fff}.blank .card>*,.blank .head{visibility:hidden}.blank .card{border-color:transparent;box-shadow:none}@media(max-width:700px){.card{padding-right:25%}.controls{gap:3px}.head h1{font-size:22px}}@media(prefers-reduced-motion:reduce){.card.fade{animation:none}}`;

const EXPORT_JS = `var $=function(id){return document.getElementById(id)},i=0,step=0,n=D.length;
function render(a){var d=D[i];$('number').textContent=(i+1)+' av '+n+' · '+d.l;$('question').innerHTML=d.q;$('tree').innerHTML=d.t||'';$('card').classList.toggle('hastree',!!d.t);$('card').classList.remove('solving');showTree(d.tn?0:99);$('hint').innerHTML=d.h||'';$('hint').hidden=true;$('h').disabled=!d.h;$('steps').textContent='';$('answer').innerHTML='Svar: '+d.a;$('answer').hidden=true;step=0;$('prev').disabled=i===0;$('next').disabled=i===n-1;$('viewer').classList.remove('blank');if(a){$('card').classList.remove('fade');void $('card').offsetWidth;$('card').classList.add('fade')}$('card').scrollTop=0}
function move(k){if(i+k>=0&&i+k<n){i+=k;render(true)}}
function hint(){if(D[i].h)$('hint').hidden=!$('hint').hidden}
function showTree(k){$('tree').hidden=k<1;var e=$('tree').querySelectorAll('[data-l]');for(var j=0;j<e.length;j++)e[j].style.display=+e[j].getAttribute('data-l')>k?'none':''}
function sol(){var d=D[i];if(step<d.tn){showTree(++step)}else if(step-d.tn<d.s.length){var p=document.createElement('p'),k=step-d.tn;p.innerHTML=(d.s.length>1?'<span class="stepno">Steg '+(k+1)+' av '+d.s.length+'</span>':'')+d.s[k];step++;$('steps').appendChild(p);$('card').classList.add('solving')}else $('answer').hidden=false}
function ans(){$('answer').hidden=!$('answer').hidden}
function blank(){$('viewer').classList.toggle('blank')}
function full(){try{var e=document.documentElement;if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else{(e.requestFullscreen||e.webkitRequestFullscreen).call(e)}}catch(x){alert('Helskärm kunde inte öppnas. Använd webbläsarens helskärmskommando.')}}
function tap(id,f){$(id).onclick=function(e){f();if(e.detail)this.blur()}}
tap('next',function(){move(1)});tap('prev',function(){move(-1)});tap('h',hint);tap('s',sol);tap('f',ans);tap('b',blank);tap('full',full);
$('settingsBtn').onclick=function(){$('settings').hidden=!$('settings').hidden};$('closeSettings').onclick=function(){$('settings').hidden=true};
function apply(){var h=$('height').value,s=$('size').value;document.documentElement.style.setProperty('--top',h+'vh');document.documentElement.style.setProperty('--math','clamp(24px,'+s+'vw,80px)');$('heightOut').value=h+'%';$('sizeOut').value=String(s).replace('.',',')+' vw';try{localStorage.setItem('matteboStudioSettings',JSON.stringify({h:h,s:s}))}catch(x){}}
$('height').oninput=apply;$('size').oninput=apply;$('reset').onclick=function(){$('height').value=30;$('size').value=4.1;apply()};
try{var p=JSON.parse(localStorage.getItem('matteboStudioSettings'));if(p){$('height').value=p.h||p.top||30;$('size').value=p.s||p.size||4.1;apply()}}catch(x){}
document.addEventListener('keydown',function(e){var t=e.target&&e.target.tagName;if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||t==='INPUT'||t==='TEXTAREA'||t==='SELECT'||!$('settings').hidden)return;var k=e.key.toLowerCase();if(t==='BUTTON'&&(k===' '||k==='enter'))return;var f={' ':function(){move(1)},arrowright:function(){move(1)},arrowleft:function(){move(-1)},l:hint,s:sol,f:ans,b:blank}[k];if(f){e.preventDefault();f()}});
render(false);`;

/** One lesson as a single self-contained HTML file: inline CSS/JS, no network, no student data. */
export const buildStandaloneHtml = (p: StudioPresentation): string => {
  const data = p.slides.map((s) => ({
    l: s.label,
    q: richToHtml(s.question),
    h: s.hint ? richToHtml(s.hint) : "",
    s: s.steps.map(richToHtml),
    a: richToHtml(s.answer),
    t: s.tree ? treeToSvg(s.tree) : "",
    tn: treeRevealSteps(s),
  }));
  // "<" never appears raw inside the script block, so the data cannot close it.
  const json = JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028|\u2029/g, " ");
  return (
    `<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
    `<title>${esc(p.title)} – Lektion ${p.lesson}</title><style>${EXPORT_CSS}</style></head><body>` +
    `<main id="viewer" class="viewer"><header class="head"><div class="eyebrow">${esc(`Mattebo · ${describePresentation(p)}`)}</div><h1>${esc(p.title)}</h1></header>` +
    `<section class="stage"><article class="card" id="card"><div class="number" id="number"></div><div class="question" id="question"></div><div id="tree"></div>` +
    `<div class="reveal"><p class="hint" id="hint" hidden></p><div id="steps"></div><p class="answer" id="answer" hidden></p></div></article></section>` +
    `<nav class="controls"><button id="prev" aria-label="Föregående bild">←</button><button id="next">Nästa →</button><button id="h">Ledtråd (L)</button>` +
    `<button id="s">Lösning (S)</button><button id="f">Facit (F)</button><button id="b">Tom tavla (B)</button><span class="spacer"></span>` +
    `<button id="settingsBtn">Inställningar</button><button id="full">Helskärm</button></nav>` +
    `<aside class="settings" id="settings" hidden><strong>Whiteboardinställningar</strong>` +
    `<label>Fri höjd upptill: <output id="heightOut">30%</output><input id="height" type="range" min="15" max="48" value="30"></label>` +
    `<label>Textstorlek: <output id="sizeOut">4,1 vw</output><input id="size" type="range" min="2.5" max="5.5" step="0.1" value="4.1"></label>` +
    `<button id="reset">Återställ</button> <button id="closeSettings">Stäng</button></aside></main>` +
    `<script>var D=${json};${EXPORT_JS}</script></body></html>`
  );
};

export const exportFileName = (p: StudioPresentation) => `mattebo-studio-ak${p.grade}-${p.chapter}-${p.section}-lektion${p.lesson}.html`;
