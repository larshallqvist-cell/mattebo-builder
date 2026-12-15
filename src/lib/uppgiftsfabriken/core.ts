/**
 * Uppgiftsfabriken – shared building blocks for the task engine: the task
 * contract, a seeded random source, exact fractions, Swedish number formatting,
 * the small math markup used in task texts and an exact expression evaluator.
 * Pure TypeScript with no imports, so the engine can later run on the server too.
 *
 * Markup in texts: {3/4} fraction, {2 3/4} mixed number, x^2 or 10^{12} power.
 */

export type Level = "E" | "C" | "A" | "Extra";
export const LEVELS: Level[] = ["E", "C", "A", "Extra"];
export type AreaId = "brak" | "procent" | "algebra" | "aritmetik";
export type AnswerType = "value" | "expression" | "reasoning" | "multiple_choice";
export interface Frac { n: number; d: number }

export interface Task {
  id: string;
  /** Kind of task, e.g. berakna, omvant, felanalys, bevis. */
  type: string;
  grade: number;
  area: AreaId;
  subtopic: string;
  level: Level;
  text: string;
  /** Machine-readable form (ASCII, x as unknown) used to verify the answer. */
  mathExpression?: string;
  answer: string;
  answerValue?: Frac;
  /** Only the printed form counts as the answer (e.g. a simplified fraction). */
  exactForm: boolean;
  acceptable: string[];
  solution: string[];
  hints: string[];
  answerType: AnswerType;
  /** Reasoning and open tasks that a teacher has to assess. */
  manual: boolean;
  seed: number;
}

export interface Draft {
  type: string;
  text: string;
  answer: string;
  value?: Frac;
  expr?: string;
  /** Only the printed answer form counts (e.g. "förläng med 4"). */
  exactForm?: boolean;
  acceptable?: string[];
  solution?: string[];
  hints?: string[];
  answerType?: AnswerType;
}
export type Gen = (r: Rng, grade: number) => Draft;
export interface Subtopic { id: string; area: AreaId; name: string; fromGrade: number; gens: Record<Level, Gen[]> }

// ---------- random ----------
export interface Rng {
  next(): number;
  int(lo: number, hi: number): number;
  pick<T>(xs: readonly T[]): T;
  shuffle<T>(xs: readonly T[]): T[];
  bool(p?: number): boolean;
}
export const makeRng = (seed: number): Rng => {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1));
  return {
    next, int,
    pick: (xs) => xs[int(0, xs.length - 1)],
    shuffle: (xs) => { const o = [...xs]; for (let i = o.length - 1; i > 0; i--) { const j = int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; },
    bool: (p = 0.5) => next() < p,
  };
};
export const mixSeed = (...parts: number[]) => {
  let h = 0x811c9dc5;
  for (const x of parts) { h ^= x >>> 0; h = Math.imul(h, 0x01000193); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; }
  return h >>> 0;
};
/** Calls make until it returns a value; a generator that cannot find one is a bug. */
export const until = <T>(make: () => T | null | undefined | false): T => {
  for (let i = 0; i < 2000; i++) { const v = make(); if (v !== null && v !== undefined && v !== false) return v as T; }
  throw new Error("Uppgiftsgeneratorn hittade inga giltiga tal");
};

// ---------- exact fractions ----------
export const gcd = (a: number, b: number) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b);
export const fr = (n: number, d = 1): Frac => {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0) throw new Error("Ogiltigt bråk");
  const g = gcd(n, d), s = d < 0 ? -1 : 1;
  return { n: (s * n) / g || 0, d: (s * d) / g };
};
export const add = (a: Frac, b: Frac) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Frac, b: Frac) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Frac, b: Frac) => fr(a.n * b.n, a.d * b.d);
export const div = (a: Frac, b: Frac) => { if (b.n === 0) throw new Error("Division med noll"); return fr(a.n * b.d, a.d * b.n); };
export const neg = (a: Frac) => fr(-a.n, a.d);
export const eq = (a: Frac, b: Frac) => a.n === b.n && a.d === b.d;
export const cmp = (a: Frac, b: Frac) => Math.sign(a.n * b.d - b.n * a.d);
export const powF = (a: Frac, e: number): Frac => {
  if (!Number.isInteger(e)) throw new Error("Exponenten måste vara ett heltal");
  if (e < 0) return powF(div(fr(1), a), -e);
  let v = fr(1); for (let i = 0; i < e; i++) v = mul(v, a); return v;
};
export const terminating = (f: Frac) => { let d = f.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; };
export const roundTo = (f: Frac, places: number) => { const p = 10 ** places; const x = (Math.abs(f.n) * p) / f.d; return fr(Math.sign(f.n) * Math.floor(x + 0.5), p); };

// ---------- Swedish formatting ----------
export const NB = "\u00a0";
export const MINUS = "−";
const group = (digits: string) => (digits.length < 5 ? digits : digits.replace(/\B(?=(\d{3})+$)/g, NB));
export const int = (n: number) => (n < 0 ? MINUS : "") + group(String(Math.abs(n)));
/** Decimal form with comma; only for fractions that terminate. */
export const dec = (f: Frac, minPlaces = 0): string => {
  if (!terminating(f)) throw new Error("Talet har ingen ändlig decimalform");
  let k = 0; while (10 ** k % f.d !== 0) k++;
  k = Math.max(k, minPlaces);
  const scaled = Math.abs(f.n) * (10 ** k / f.d);
  const s = String(scaled).padStart(k + 1, "0");
  return (f.n < 0 ? MINUS : "") + group(s.slice(0, s.length - k)) + (k ? "," + s.slice(s.length - k) : "");
};
/** Fraction markup (or an integer). */
export const F = (f: Frac) => (f.d === 1 ? int(f.n) : `${f.n < 0 ? MINUS : ""}{${Math.abs(f.n)}/${f.d}}`);
/** Mixed-number markup when the value is larger than one. */
export const M = (f: Frac) => {
  const n = Math.abs(f.n), w = Math.floor(n / f.d), r = n % f.d;
  return f.d === 1 || w === 0 ? F(f) : `${f.n < 0 ? MINUS : ""}{${w} ${r}/${f.d}}`;
};
export const FM = (f: Frac) => (f.d === 1 || Math.abs(f.n) < f.d ? F(f) : `${F(f)} = ${M(f)}`);
export const raw = (n: number | string, d: number | string) => `{${n}/${d}}`;
/** A percentage, given as the number in front of the % sign. */
export const pct = (f: Frac | number) => { const v = typeof f === "number" ? fr(f) : f; return `${terminating(v) ? dec(v) : M(v)}${NB}%`; };
export const approx = (f: Frac, places: number) => dec(roundTo(f, places));
export const kr = (n: number) => `${int(n)}${NB}kr`;
export const money = (f: Frac) => `${f.d === 1 ? int(f.n) : dec(f, 2)}${NB}kr`;
/** ASCII form of a number for mathExpression. */
export const X = (f: Frac | number) => { const v = typeof f === "number" ? fr(f) : f; return v.d === 1 ? (v.n < 0 ? `(${v.n})` : `${v.n}`) : `(${v.n}/${v.d})`; };

export const NAMES = ["Ali", "Bea", "Elsa", "Hugo", "Maja", "Noah", "Sara", "Leo", "Mira", "Kim", "Tova", "Liam", "Omar", "Alva", "Vera", "Nora"] as const;

export const calc = (type: string, text: string, value: Frac, o: Partial<Draft> = {}): Draft => ({ type, text, value, answer: o.answer ?? F(value), ...o });
export const reason = (type: string, text: string, answer: string, o: Partial<Draft> = {}): Draft => ({ type, text, answer, answerType: "reasoning", ...o });

// ---------- markup ----------
export type MathSeg = { t: "text"; v: string } | { t: "frac"; w?: string; n: string; d: string } | { t: "sup"; v: string };
const MARK = /\{(?:(\d+) (?=\d+\/))?([^{}/]+)\/([^{}]+)\}|\^\{([^{}]+)\}|\^(−?\d+)/g;
export const parseMath = (text: string): MathSeg[] => {
  const out: MathSeg[] = []; let last = 0;
  for (const m of text.matchAll(MARK)) {
    if (m.index! > last) out.push({ t: "text", v: text.slice(last, m.index) });
    if (m[2] !== undefined) out.push({ t: "frac", w: m[1], n: m[2], d: m[3] });
    else out.push({ t: "sup", v: m[4] ?? m[5] });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ t: "text", v: text.slice(last) });
  return out;
};
/** Plain text without markup, e.g. for search, duplicate checks and typed answers. */
export const plain = (text: string) =>
  parseMath(text).map((s) => (s.t === "text" ? s.v : s.t === "sup" ? `^${s.v}` : `${s.w ? s.w + " " : ""}${s.n}/${s.d}`)).join("").replace(/\u00a0/g, " ");

// ---------- exact evaluator ----------
/** Evaluates + − * / ^, parentheses, decimals and implicit multiplication (3x, 2(x+1)) exactly. */
export const evalExpr = (src: string, vars: Record<string, Frac> = {}): Frac => {
  const s = src.replace(/\s+/g, ""); let i = 0;
  const primary = (): Frac => {
    const c = s[i];
    if (c === "(") { i++; const v = expr(); if (s[i] !== ")") throw new Error("Parentes saknas"); i++; return v; }
    const m = /^\d+(\.\d+)?/.exec(s.slice(i));
    if (m) { i += m[0].length; const [ip, fp = ""] = m[0].split("."); return fr(Number(ip + fp), 10 ** fp.length); }
    if (c && /[a-z]/.test(c)) { i++; const v = vars[c]; if (!v) throw new Error(`Okänd variabel ${c}`); return v; }
    throw new Error(`Oväntat tecken i uttrycket: ${src}`);
  };
  const power = (): Frac => { const b = primary(); if (s[i] === "^") { i++; const e = unary(); if (e.d !== 1) throw new Error("Exponenten måste vara ett heltal"); return powF(b, e.n); } return b; };
  const unary = (): Frac => { if (s[i] === "-") { i++; return neg(unary()); } return power(); };
  const term = (): Frac => {
    let v = unary();
    for (;;) {
      const c = s[i];
      if (c === "*") { i++; v = mul(v, unary()); }
      else if (c === "/") { i++; v = div(v, unary()); }
      else if (c && /[a-z(]/.test(c)) v = mul(v, power());
      else return v;
    }
  };
  const expr = (): Frac => { let v = term(); for (;;) { if (s[i] === "+") { i++; v = add(v, term()); } else if (s[i] === "-") { i++; v = sub(v, term()); } else return v; } };
  const v = expr();
  if (i !== s.length) throw new Error(`Oväntat tecken i uttrycket: ${src}`);
  return v;
};

/**
 * Verifies a task against its machine-readable form: true/false, or null when
 * the task has none (reasoning and open tasks).
 */
export const checkTask = (t: Pick<Task, "mathExpression" | "answerValue" | "answerType">): boolean | null => {
  const e = t.mathExpression;
  if (!e) return null;
  if (!e.includes("=")) return t.answerValue ? eq(evalExpr(e), t.answerValue) : null;
  const [l, r] = e.split("=");
  if (t.answerType === "expression") {
    return [0, 1].every((k) => {
      const vars: Record<string, Frac> = {};
      "abcdefghijklmnopqrstuvwxyz".split("").forEach((c, j) => { vars[c] = fr(2 + ((j * 7 + k * 5) % 11), 1 + k); });
      return eq(evalExpr(l, vars), evalExpr(r, vars));
    });
  }
  if (!t.answerValue) return null;
  return eq(evalExpr(l, { x: t.answerValue }), evalExpr(r, { x: t.answerValue }));
};
