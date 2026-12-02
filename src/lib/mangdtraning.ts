/** Mängdträning: fixed task banks (the bank itself is server-only), exact self-grading and per-area progress.
 *  Pure rules, no imports, so the edge function grades with an identical copy. */

export type FracForm = "any" | "mixed" | "fraction" | "integer";
export type Part =
  | { kind: "frac"; label?: string; n: number; d: number; form: FracForm; lowest?: boolean; suffix?: string }
  /** unit: the student must write % or procentenheter themselves (concept check). tol: allowed rounding. */
  | { kind: "num"; label?: string; value: number; tol?: number; suffix?: string; unit?: "%" | "pe" }
  | { kind: "choice"; label?: string; options: string[]; answer: number };
export type Task = { q: string; parts: Part[]; hint?: string };
export type Area = { key: string; title: string; short: string; hint: string };
export type Module = { key: string; title: string; grade: number; areas: Area[] };

/** What the page sees of a task: never the answer. */
export type PublicPart =
  | { kind: "frac"; label?: string; form: FracForm; suffix?: string }
  | { kind: "num"; label?: string; suffix?: string; needsUnit?: boolean }
  | { kind: "choice"; label?: string; options: string[] };
export type PublicTask = { q: string; parts: PublicPart[] };

export const TASKS_PER_AREA = 60;

export const MODULES: Module[] = [
  {
    key: "ak6", title: "Mängdträning åk 6", grade: 6,
    areas: [
      { key: "brak_blandad", title: "Bråkform och blandad form", short: "Bråk ↔ blandad", hint: "Dela täljaren med nämnaren. Antalet hela blir heltalsdelen och resten blir ny täljare. Baklänges: hela · nämnaren + täljaren." },
      { key: "brak_decimal", title: "Bråk, blandad form och decimalform", short: "Bråk ↔ decimal", hint: "Tänk tiondelar, hundradelar och tusendelar: 0,25 = 25/100 = 1/4. Förkorta så långt det går." },
      { key: "forandringsfaktor", title: "Förändringsfaktor", short: "Förändringsfaktor", hint: "Höjning: 1 + procent i decimalform. Sänkning: 1 − procent i decimalform. Nytt värde = gammalt värde · faktorn." },
      { key: "procent_enheter", title: "Procent och procentenheter", short: "Procent & procentenheter", hint: "Procentenheter = skillnaden mellan procentsatserna. Procent = skillnaden jämförd med startvärdet." },
    ],
  },
];
export const moduleByKey = (key: string) => MODULES.find((m) => m.key === key);
export const areaKeys = (m: Module) => m.areas.map((a) => a.key);

// ---------- Numbers and fractions ----------
type Frac = { n: number; d: number };
const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const norm = (s: string) => s.trim().replace(/[−–]/g, "-").replace(/[\u00a0\u202f]/g, " ").replace(/\s+/g, " ").replace(/\s*\/\s*/g, "/");

export type ParsedFrac = { value: Frac; form: "integer" | "fraction" | "mixed" | "decimal"; lowest: boolean };
/** Reads 3/4, 1 3/4, 7, −1 1/2, 1,5 or 1.5. Zero denominators and junk give null. */
export function parseFrac(raw: string): ParsedFrac | null {
  const s = norm(raw).replace(/\s*(pizzor|pizza|m|meter|liter|l)$/i, "");
  let m = /^([+-]?)(\d+)$/.exec(s);
  if (m) { const v = Number(m[2]) * (m[1] === "-" ? -1 : 1); return { value: { n: v, d: 1 }, form: "integer", lowest: true }; }
  m = /^([+-]?)(\d+)\/(\d+)$/.exec(s);
  if (m) {
    const n = Number(m[2]), d = Number(m[3]);
    if (!d) return null;
    return { value: { n: (m[1] === "-" ? -1 : 1) * n, d }, form: "fraction", lowest: gcd(n, d) === 1 };
  }
  m = /^([+-]?)(\d+) (\d+)\/(\d+)$/.exec(s);
  if (m) {
    const w = Number(m[2]), n = Number(m[3]), d = Number(m[4]);
    if (!d || n >= d || n === 0) return null;
    return { value: { n: (m[1] === "-" ? -1 : 1) * (w * d + n), d }, form: "mixed", lowest: gcd(n, d) === 1 };
  }
  m = /^([+-]?)(\d*)[,.](\d+)$/.exec(s);
  if (m) {
    const d = 10 ** m[3].length; const n = Number((m[2] || "0") + m[3]);
    return { value: { n: (m[1] === "-" ? -1 : 1) * n, d }, form: "decimal", lowest: true };
  }
  return null;
}
const sameFrac = (a: Frac, b: Frac) => a.n * b.d === b.n * a.d;

export type ParsedNum = { value: number; unit: "%" | "pe" | null };
/** Reads 21 000, 1,5, 0.85, +5 %, −3 procentenheter, 220 kr. */
export function parseNum(raw: string): ParsedNum | null {
  let s = norm(raw).toLowerCase();
  let unit: ParsedNum["unit"] = null;
  const u = /\s*(procentenheter|procentenhet|p\.?e\.?|%|procent|kr|kronor|st|m|meter|liter|l)$/.exec(s);
  if (u) {
    const w = u[1].replace(/\./g, "");
    unit = w === "%" || w === "procent" ? "%" : w.startsWith("procentenhet") || w === "pe" ? "pe" : null;
    s = s.slice(0, u.index);
  }
  s = s.replace(/ /g, "").replace(",", ".");
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(s)) return null;
  return { value: Number(s), unit };
}

/** Swedish number: decimal comma, space as thousands separator. */
export function fmtNum(v: number): string {
  const r = Math.round(v * 1e6) / 1e6;
  const [i, f] = Math.abs(r).toString().split(".");
  const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (r < 0 ? "−" : "") + int + (f ? "," + f : "");
}
export function fmtFrac(f: Frac, form: FracForm): string {
  const g = gcd(f.n, f.d); const n = f.n / g, d = f.d / g;
  if (n % d === 0) return String(n / d);
  if (form === "mixed" && Math.abs(n) > d) return `${Math.trunc(n / d)} ${Math.abs(n) % d}/${d}`;
  return `${n}/${d}`;
}

// ---------- Grading ----------
export type PartResult = "correct" | "wrong" | "form" | "invalid";
export type Grade = { status: "correct" | "wrong" | "form" | "invalid"; parts: PartResult[]; message?: string };

const FORM_MESSAGE: Record<string, string> = {
  mixed: "Rätt värde! Skriv det i blandad form, till exempel 1 1/2.",
  fraction: "Rätt värde! Skriv det i bråkform, till exempel 3/2.",
  integer: "Rätt värde! Skriv det som ett heltal.",
  lowest: "Rätt värde! Förkorta bråket så långt det går.",
  unit: "Rätt tal! Skriv också om svaret är % eller procentenheter.",
};

function gradePart(p: Part, raw: string): { r: PartResult; why?: string } {
  const input = typeof raw === "string" ? raw.slice(0, 40) : "";
  if (!input.trim()) return { r: "invalid" };
  if (p.kind === "choice") {
    const i = Number(input);
    if (!Number.isInteger(i) || i < 0 || i >= p.options.length) return { r: "invalid" };
    return { r: i === p.answer ? "correct" : "wrong" };
  }
  if (p.kind === "num") {
    const v = parseNum(input);
    if (!v) return { r: "invalid" };
    const tol = p.tol ?? 1e-9;
    if (Math.abs(Math.abs(v.value) - Math.abs(p.value)) > tol) return { r: "wrong" };
    if (p.unit) {
      if (v.unit === null) return { r: "form", why: "unit" };
      if (v.unit !== p.unit) return { r: "wrong" };
    }
    return { r: "correct" };
  }
  const v = parseFrac(input);
  if (!v) return { r: "invalid" };
  if (!sameFrac(v.value, p)) return { r: "wrong" };
  if (p.form === "any") return { r: "correct" };
  const whole = p.n % p.d === 0;
  if (p.form === "integer") return v.form === "integer" ? { r: "correct" } : { r: "form", why: "integer" };
  if (p.form === "mixed" && !whole && v.form !== "mixed") return { r: "form", why: "mixed" };
  if (p.form === "fraction" && v.form !== "fraction") return { r: "form", why: "fraction" };
  if (p.lowest && !v.lowest) return { r: "form", why: "lowest" };
  return { r: "correct" };
}

/** Grades every part. Any wrong part makes the task wrong; a right value in the wrong form asks for a rewrite (not saved). */
export function gradeTask(t: Task, answers: readonly string[]): Grade {
  const res = t.parts.map((p, i) => gradePart(p, answers[i] ?? ""));
  const parts = res.map((x) => x.r);
  if (parts.includes("invalid")) return { status: "invalid", parts, message: "Kontrollera hur du skrev svaret, till exempel 3/4, 1 1/2 eller 0,75." };
  if (parts.includes("wrong")) return { status: "wrong", parts };
  const f = res.find((x) => x.r === "form");
  if (f) return { status: "form", parts, message: FORM_MESSAGE[f.why ?? "mixed"] };
  return { status: "correct", parts };
}

export function facit(t: Task): string {
  return t.parts.map((p) => {
    const v = p.kind === "choice" ? p.options[p.answer]
      : p.kind === "num" ? fmtNum(p.value) + (p.unit === "%" ? " %" : p.unit === "pe" ? " procentenheter" : p.suffix ? ` ${p.suffix}` : "")
      : fmtFrac(p, p.form) + (p.suffix ? ` ${p.suffix}` : "");
    return p.label ? `${p.label} ${v}` : v;
  }).join(" · ");
}

export function publicTask(t: Task): PublicTask {
  return {
    q: t.q,
    parts: t.parts.map((p): PublicPart => p.kind === "choice" ? { kind: "choice", label: p.label, options: p.options }
      : p.kind === "num" ? { kind: "num", label: p.label, suffix: p.unit ? undefined : p.suffix, needsUnit: !!p.unit }
      : { kind: "frac", label: p.label, form: p.form, suffix: p.suffix }),
  };
}

// ---------- Progress ----------
/** One area's current attempt: results[i] is whether task i+1 was right. A new attempt replaces the old one. */
export type AreaProgress = { attempt: number; results: boolean[]; startedAt: string; updatedAt: string; finishedAt: string | null };
export type Progress = Record<string, AreaProgress>;

const isIso = (v: unknown): v is string => typeof v === "string" && v.length <= 40 && !Number.isNaN(Date.parse(v));
/** Validates stored progress; anything malformed is dropped. */
export function parseProgress(raw: unknown, keys: readonly string[]): Progress {
  const out: Progress = {};
  if (!raw || typeof raw !== "object") return out;
  for (const k of keys) {
    const a = (raw as Record<string, unknown>)[k] as Record<string, unknown> | undefined;
    if (!a || typeof a !== "object") continue;
    if (!Number.isInteger(a.attempt) || (a.attempt as number) < 1) continue;
    if (!Array.isArray(a.results) || a.results.length > TASKS_PER_AREA || !a.results.every((x) => typeof x === "boolean")) continue;
    if (!isIso(a.startedAt) || !isIso(a.updatedAt)) continue;
    out[k] = { attempt: a.attempt as number, results: a.results as boolean[], startedAt: a.startedAt, updatedAt: a.updatedAt, finishedAt: isIso(a.finishedAt) ? a.finishedAt : null };
  }
  return out;
}

export function recordAnswer(p: Progress, area: string, correct: boolean, now: string, total = TASKS_PER_AREA): Progress {
  const cur = p[area] ?? { attempt: 1, results: [], startedAt: now, updatedAt: now, finishedAt: null };
  if (cur.results.length >= total) return p;
  const results = [...cur.results, correct];
  return { ...p, [area]: { ...cur, results, updatedAt: now, finishedAt: results.length >= total ? now : null } };
}

/** "Börja om": a fresh attempt that replaces the previous result for this area only. */
export function resetArea(p: Progress, area: string, now: string): Progress {
  const attempt = (p[area]?.attempt ?? 0) + 1;
  return { ...p, [area]: { attempt, results: [], startedAt: now, updatedAt: now, finishedAt: null } };
}

export type AreaSummary = { done: number; correct: number; total: number; attempt: number; finished: boolean; updatedAt: string | null };
export function summarize(a: AreaProgress | undefined, total = TASKS_PER_AREA): AreaSummary {
  if (!a) return { done: 0, correct: 0, total, attempt: 0, finished: false, updatedAt: null };
  return { done: a.results.length, correct: a.results.filter(Boolean).length, total, attempt: a.attempt, finished: a.results.length >= total, updatedAt: a.updatedAt };
}
