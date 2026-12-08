export type Figure = { kind: "rectangle" | "triangle" | "circle" | "angle" | "box" | "cylinder" | "pyramid"; labels: string[] };
export type Question = {
  id: string;
  kind: "choice" | "short" | "match" | "explain";
  prompt: string;
  options?: string[];
  left?: string[];
  right?: string[];
  unit?: string;
  figure?: Figure;
};
export type Answer = string | string[];
export type Marking = { answer?: Answer; aliases?: string[]; explanation: string };
export type Pack = { key: string; grade: number; chapter: number; section: number; title: string; questions: Question[]; marking: Marking[] };
export type PublicPack = Omit<Pack, "marking">;
export type Round = { id: string; grade: number; pack_key: string; title: string; questions: Question[]; is_open: boolean; created_at: string };
export type Submission = { id: string; round_id: string; user_id: string; answers: Answer[]; correct: (boolean | null)[]; score: number; total: number; created_at: string; teacher_note: string; reviewed_at: string | null };

export function publicPack(pack: Pack): PublicPack {
  const { marking: _marking, ...safe } = pack;
  return safe;
}

export function complete(q: Question, answer: unknown): answer is Answer {
  if (q.kind === "match") return Array.isArray(answer) && answer.length === q.left?.length && answer.every((v) => typeof v === "string" && q.right?.includes(v)) && new Set(answer).size === answer.length;
  if (typeof answer !== "string" || !answer.trim() || answer.length > 2000) return false;
  return q.kind !== "choice" || Boolean(q.options?.includes(answer));
}

const normalize = (value: string) => value.trim().toLocaleLowerCase("sv-SE").replace(/−/g, "-").replace(/\s+/g, "").replace(/,/g, ".");
function number(value: string): number | null {
  const clean = normalize(value);
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:\/[+-]?\d+(?:\.\d+)?)?$/.test(clean)) return null;
  const [a, b] = clean.split("/").map(Number);
  const result = b === undefined ? a : a / b;
  return Number.isFinite(result) ? result : null;
}

/** Only explicit equivalent forms or exact numeric values; explanations remain ungraded. */
export function gradePack(pack: Pack, answers: unknown): { answers: Answer[]; correct: (boolean | null)[]; score: number; total: number } {
  if (!Array.isArray(answers) || answers.length !== 5 || pack.questions.length !== 5) throw new Error("Svara på alla fem frågor innan du lämnar in.");
  const checked: Answer[] = [];
  const correct = pack.questions.map((q, i) => {
    const answer: unknown = answers[i];
    if (!complete(q, answer)) throw new Error(`Kontrollera svaret på fråga ${i + 1}.`);
    checked.push(typeof answer === "string" ? answer.trim() : [...answer]);
    if (q.kind === "explain") return null;
    const marking = pack.marking[i];
    if (!marking || marking.answer === undefined) throw new Error("Facit saknas.");
    if (q.kind === "match") return Array.isArray(answer) && Array.isArray(marking.answer) && answer.every((v, j) => v === marking.answer?.[j]);
    if (typeof answer !== "string" || typeof marking.answer !== "string") return false;
    if (q.kind === "choice") return answer === marking.answer;
    const target = number(marking.answer);
    const candidate = number(answer);
    if (target !== null && candidate !== null) return candidate === target;
    return [marking.answer, ...(marking.aliases ?? [])].some((v) => normalize(v) === normalize(answer));
  });
  return { answers: checked, correct, score: correct.filter((v) => v === true).length, total: correct.filter((v) => v !== null).length };
}