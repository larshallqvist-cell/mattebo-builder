/**
 * Uppgiftsfabriken – worksheet engine: settings, level distribution, seeded
 * generation without duplicates, and page layout. No UI and no network.
 */
import { ALGEBRA } from "./algebra";
import { ARITMETIK } from "./aritmetik";
import { BRAK } from "./brak";
import { PROCENT } from "./procent";
import { F, LEVELS, dec, makeRng, mixSeed, plain, terminating, type AreaId, type Draft, type Level, type Subtopic, type Task } from "./core";

export * from "./core";

export const AREAS: { id: AreaId; name: string }[] = [
  { id: "brak", name: "Bråk" },
  { id: "procent", name: "Procent" },
  { id: "algebra", name: "Algebra och ekvationer" },
  { id: "aritmetik", name: "Taluppfattning och aritmetik" },
];
export const SUBTOPICS: Subtopic[] = [...BRAK, ...PROCENT, ...ALGEBRA, ...ARITMETIK];
export const subtopicsFor = (grade: number) => SUBTOPICS.filter((s) => s.fromGrade <= grade);
export const GRADES = [6, 7, 8, 9] as const;
export const BOOKS = ["Gamma", "X", "Y", "Z"] as const;
export type Book = (typeof BOOKS)[number];
export const BOOK_FOR_GRADE: Record<number, Book> = { 6: "Gamma", 7: "X", 8: "Y", 9: "Z" };
export const LEVEL_LABEL: Record<Level, string> = { E: "E", C: "C", A: "A", Extra: "Extra" };
export const TYPE_LABEL: Record<string, string> = {
  berakna: "Beräkning", begrepp: "Begrepp", textuppgift: "Textuppgift", omvant: "Omvänt problem", felanalys: "Felanalys",
  bevis: "Bevis och motivering", konstruera: "Eget exempel", "flera-losningar": "Flera lösningar", generalisera: "Generalisering", problemlosning: "Problemlösning",
};
export const MAX_TASKS = 200;
export const DIST_PRESETS: { name: string; dist: Record<Level, number> }[] = [
  { name: "Standard", dist: { E: 50, C: 30, A: 15, Extra: 5 } },
  { name: "Träning", dist: { E: 80, C: 20, A: 0, Extra: 0 } },
  { name: "Fördjupning", dist: { E: 15, C: 35, A: 35, Extra: 15 } },
  { name: "Bara A", dist: { E: 0, C: 0, A: 100, Extra: 0 } },
];

export type AnswerSpace = "svar" | "utrakning" | "ingen";
export type Facit = "ingen" | "svar" | "losningar";
export interface WorksheetConfig {
  title: string;
  grade: number;
  book: Book;
  /** 0 = no chapter on the sheet. */
  chapter: number;
  subtopics: string[];
  /** Weights per level; shown and used as percentages of their sum. */
  dist: Record<Level, number>;
  count: number;
  order: "slump" | "stigande";
  columns: 1 | 2 | 3;
  answerSpace: AnswerSpace;
  /** Height in mm of the working space under each task. */
  workSpace: 15 | 30 | 50;
  showLevel: boolean;
  facit: Facit;
  seed: number;
}
export const newSeed = () => 100000 + Math.floor(Math.random() * 900000);
export const defaultConfig = (grade = 7): WorksheetConfig => ({
  title: "Arbetsblad", grade, book: BOOK_FOR_GRADE[grade], chapter: 0,
  subtopics: ["brak-addsub", "procent-delen"], dist: { ...DIST_PRESETS[0].dist }, count: 20, order: "stigande",
  columns: 2, answerSpace: "svar", workSpace: 30, showLevel: true, facit: "svar", seed: 123456,
});

const oneOf = <T,>(v: unknown, xs: readonly T[], d: T): T => (xs.includes(v as T) ? (v as T) : d);
const whole = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d);
/** Reads stored settings (a saved template or the last sheet) and repairs anything outside the allowed values. */
export const parseConfig = (input: unknown): WorksheetConfig => {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const grade = oneOf(o.grade, GRADES, 7), d = defaultConfig(grade);
  const known = new Set(subtopicsFor(grade).map((s) => s.id));
  const dist = (o.dist && typeof o.dist === "object" ? o.dist : {}) as Record<string, unknown>;
  return {
    title: typeof o.title === "string" ? o.title.slice(0, 80) : d.title,
    grade, book: oneOf(o.book, BOOKS, d.book), chapter: whole(o.chapter, 0, 9, 0),
    subtopics: Array.isArray(o.subtopics) ? [...new Set(o.subtopics.filter((s): s is string => typeof s === "string" && known.has(s)))] : d.subtopics.filter((s) => known.has(s)),
    dist: Object.fromEntries(LEVELS.map((l) => [l, whole(dist[l], 0, 100, d.dist[l])])) as Record<Level, number>,
    count: whole(o.count, 1, MAX_TASKS, d.count), order: oneOf(o.order, ["slump", "stigande"] as const, d.order),
    columns: oneOf(o.columns, [1, 2, 3] as const, d.columns), answerSpace: oneOf(o.answerSpace, ["svar", "utrakning", "ingen"] as const, d.answerSpace),
    workSpace: oneOf(o.workSpace, [15, 30, 50] as const, d.workSpace), showLevel: typeof o.showLevel === "boolean" ? o.showLevel : d.showLevel,
    facit: oneOf(o.facit, ["ingen", "svar", "losningar"] as const, d.facit), seed: whole(o.seed, 1, 999999999, d.seed),
  };
};

/** Splits count over the levels in proportion to the weights (largest remainders), so the parts always add up. */
export const levelCounts = (count: number, dist: Record<Level, number>): Record<Level, number> => {
  const w = LEVELS.map((l) => Math.max(0, dist[l] || 0)), sum = w.reduce((a, b) => a + b, 0);
  if (sum === 0) return { E: count, C: 0, A: 0, Extra: 0 };
  const exact = w.map((x) => (x * count) / sum), base = exact.map(Math.floor);
  let left = count - base.reduce((a, b) => a + b, 0);
  for (const i of exact.map((x, i) => [x - base[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[1])) { if (left-- <= 0) break; base[i]++; }
  return Object.fromEntries(LEVELS.map((l, i) => [l, base[i]])) as Record<Level, number>;
};
export const levelPercents = (dist: Record<Level, number>) => levelCounts(100, dist);

/** Turns a generator's draft into the full task contract (shared by worksheets and on-screen training). */
export const toTask = (d: Draft, sub: Subtopic, level: Level, grade: number, seed: number, id: string): Task => {
  const forms = d.value && !d.exactForm ? [plain(F(d.value)), ...(terminating(d.value) ? [dec(d.value)] : [])] : [];
  const answerType = d.answerType ?? "value";
  return {
    id, type: d.type, grade, area: sub.area, subtopic: sub.id, level,
    text: d.text, mathExpression: d.expr, answer: d.answer, answerValue: d.value, exactForm: Boolean(d.exactForm),
    acceptable: [...new Set([plain(d.answer), ...forms, ...(d.acceptable ?? [])])],
    solution: (d.solution ?? []).filter((s, k, all) => s !== all[k - 1]), hints: d.hints ?? [], answerType, manual: answerType === "reasoning", seed,
  };
};

const TRIES = 80;
export interface Worksheet { tasks: Task[]; requested: number; /** Tasks that could not be made without repeating one. */ missing: number }

/** Builds the sheet. The same settings always give exactly the same tasks. */
export const generateWorksheet = (config: WorksheetConfig): Worksheet => {
  const pool = SUBTOPICS.filter((s) => config.subtopics.includes(s.id) && s.fromGrade <= config.grade);
  if (pool.length === 0) return { tasks: [], requested: config.count, missing: config.count };
  const counts = levelCounts(config.count, config.dist), seen = new Set<string>(), tasks: Task[] = [];
  let slot = 0;
  for (const level of LEVELS) {
    const order = makeRng(mixSeed(config.seed, 7, LEVELS.indexOf(level))).shuffle(pool);
    for (let i = 0; i < counts[level]; i++, slot++) {
      for (let t = 0; t < TRIES; t++) {
        const seed = mixSeed(config.seed, slot, t), r = makeRng(seed);
        // Spread tasks evenly over the chosen subtopics; after a few repeats, try the others too.
        const sub = t < 12 ? order[i % order.length] : r.pick(pool);
        const d = r.pick(sub.gens[level])(r, config.grade), key = plain(d.text);
        if (seen.has(key)) continue;
        seen.add(key);
        tasks.push(toTask(d, sub, level, config.grade, seed, `${config.seed}-${slot + 1}`));
        break;
      }
    }
  }
  const out = config.order === "slump" ? makeRng(mixSeed(config.seed, 99)).shuffle(tasks) : tasks;
  return { tasks: out, requested: config.count, missing: config.count - tasks.length };
};

// ---------- page layout (A4) ----------
export const PX_PER_MM = 96 / 25.4;
export const PAGE = { width: 210, height: 297, marginX: 15, marginY: 12, gap: 8, headFirst: 30, head: 9, foot: 8 } as const;
export const columnWidthMm = (cols: number) => (PAGE.width - 2 * PAGE.marginX - (cols - 1) * PAGE.gap) / cols;
export const bodyHeightMm = (first: boolean) => PAGE.height - 2 * PAGE.marginY - (first ? PAGE.headFirst : PAGE.head) - PAGE.foot;
/**
 * Places blocks of known heights into pages of columns, filling each column
 * top to bottom before the next. A block taller than a column gets its own.
 */
export const paginate = (heights: number[], cols: number, firstHeight: number, restHeight: number): number[][][] => {
  const pages: number[][][] = [];
  let page: number[][] = [[]], used = 0;
  heights.forEach((h, i) => {
    const limit = pages.length === 0 ? firstHeight : restHeight, col = page[page.length - 1];
    if (col.length > 0 && used + h > limit) {
      if (page.length < cols) page.push([]);
      else { pages.push(page); page = [[]]; }
      used = 0;
    }
    page[page.length - 1].push(i);
    used += h;
  });
  if (page.some((c) => c.length)) pages.push(page);
  return pages;
};
