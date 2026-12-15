/**
 * Uppgiftsfabriken – on-screen training for students: which tasks can be
 * corrected automatically, reading a typed answer, and drawing the next task.
 * Pure TypeScript like the rest of the engine. Nothing is stored.
 */
import { eq, fr, makeRng, mixSeed, plain, type Frac, type Level, type Subtopic, type Task } from "./core";
import { toTask } from "./index";

export const ROUND_LENGTH = 10;
/** Tasks the student has just seen are not drawn again. */
export const RECENT_LIMIT = 30;
export const TRAINING_LEVELS: { level: Level; name: string; text: string }[] = [
  { level: "E", name: "Grund", text: "Grundläggande uppgifter" },
  { level: "C", name: "Mer", text: "Flera steg och val av metod" },
  { level: "A", name: "Utmaning", text: "Resonera, förklara och tänk baklänges" },
  { level: "Extra", name: "Extra", text: "Kluriga problem" },
];

/** "auto" = the app corrects a typed number; "self" = the student compares with the facit. */
export type Grading = "auto" | "self";
export const gradingOf = (t: Pick<Task, "answerType" | "answerValue">): Grading => (t.answerType === "value" && t.answerValue ? "auto" : "self");

const clean = (s: string) => s.replace(/[\u00a0\u202f]/g, " ").replace(/[−–]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
const NUMBER = /^(-?) ?(?:(\d+) (\d+) ?\/ ?(\d+)|(\d+) ?\/ ?(\d+)|(\d{1,3}(?: \d{3})+|\d+)(?:[,.](\d+))?)(?: ?(?:%|[a-zåäö][a-zåäö0-9²³/ ]*))?$/;
/** Reads a typed number: 12, −3, 0,75, 3/4, 2 3/4, with an optional unit after it. Null when it is not a number. */
export const parseAnswer = (input: string): Frac | null => {
  const m = NUMBER.exec(clean(input).replace(/^(?:[a-z] ?)?[=≈] ?/, ""));
  if (!m) return null;
  const sign = m[1] ? -1 : 1;
  try {
    if (m[2]) { const d = Number(m[4]); return d ? fr(sign * (Number(m[2]) * d + Number(m[3])), d) : null; }
    if (m[5]) { const d = Number(m[6]); return d ? fr(sign * Number(m[5]), d) : null; }
    const whole = m[7].replace(/ /g, ""), part = m[8] ?? "";
    return fr(sign * Number(whole + part), 10 ** part.length);
  } catch { return null; }
};

/** correct, wrong, form = right value in another form than the task asks for, invalid = not a number. */
export type Verdict = "correct" | "wrong" | "form" | "invalid";
export const checkAnswer = (t: Pick<Task, "answerValue" | "acceptable" | "exactForm">, input: string): Verdict => {
  const typed = clean(input).replace(/ ?\/ ?/g, "/");
  if (!typed) return "invalid";
  if (t.acceptable.some((a) => clean(a).replace(/ ?\/ ?/g, "/") === typed)) return "correct";
  const v = parseAnswer(input);
  if (!v || !t.answerValue) return "invalid";
  if (!eq(v, t.answerValue)) return "wrong";
  return t.exactForm ? "form" : "correct";
};

/** Subtopics of a class that have tasks on the level. */
export const trainable = (subs: readonly Subtopic[], level: Level, grade: number) => subs.filter((s) => s.fromGrade <= grade && s.gens[level].length > 0);

/** Draws one task from the chosen subtopics, avoiding the ones in `recent` (plain task texts). Null when the level has no tasks. */
export const trainingTask = (subs: readonly Subtopic[], level: Level, grade: number, seed: number, recent: ReadonlySet<string> = new Set()): Task | null => {
  const pool = trainable(subs, level, grade);
  if (pool.length === 0) return null;
  let last: Task | null = null;
  for (let t = 0; t < 40; t++) {
    const s = mixSeed(seed, t), r = makeRng(s), sub = r.pick(pool);
    last = toTask(r.pick(sub.gens[level])(r, grade), sub, level, grade, s, `t-${s}`);
    if (!recent.has(plain(last.text))) return last;
  }
  return last;
};
