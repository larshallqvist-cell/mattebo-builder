/** Pure rules for "Exportera elevresultat för analys": pseudonyms, date range and the workbook's sheets. E-mail never enters this module; names are written only when includeNames is on. */
import { FOCUS_LABEL } from "./brak";
import { GAME_RESULTS, type GameKey } from "./gameResults";
import { parseProgress as parseGym, STAGES } from "./geometrigymmet";
import { parseProgress as parseMd, MODULES, areaKeys, TASKS_PER_AREA } from "./mangdtraning";

export type Cell = string | number | null;
export type Sheet = { name: string; headers: string[]; widths: number[]; rows: Cell[][] };
export type ExportStudent = { id: string; grade: number; name: string };
export type ExportRound = { id: string; title: string; questions: unknown };
export type Bounds = { gte: string | null; lt: string | null };
export type ExportInput = {
  students: ExportStudent[]; pseudonyms: Map<string, string>;
  rows: Partial<Record<GameKey, Record<string, unknown>[]>>; rounds: ExportRound[];
  grade: number | null; from: string | null; to: string | null; createdAt: string; includeNames: boolean;
};

export const EXPORT_GRADES = [6, 7, 8, 9] as const;
/** Column a date interval is applied to, per game. Progress games only keep "last updated". */
export const RESULT_TIME: Record<GameKey, string> = {
  algebra: "created_at", procent: "created_at", brak: "created_at", ekvationer: "created_at", koordinater: "created_at", linjen: "created_at",
  tabelltestet: "created_at", braklabbet: "answered_at", kistan: "updated_at", sannolikhet: "updated_at", enheter: "updated_at", mangdtraning: "updated_at", femsnabba: "created_at",
};
/** Extra saved answer columns the export may read beyond the ChatGPT allowlist (never teacher notes). */
export const EXPORT_EXTRA_FIELDS: Partial<Record<GameKey, string>> = { braklabbet: "answer", femsnabba: "answers,correct" };
export const exportFields = (game: GameKey) => ["user_id", GAME_RESULTS[game].fields, EXPORT_EXTRA_FIELDS[game]].filter(Boolean).join(",");

const SANNOLIKHET_TASKS = 5;
const META: Record<GameKey, { area: string; row: string; difficulty: string; time: string; note: string }> = {
  algebra: { area: "Algebra", row: "Ett pass på en nivå", difficulty: "Nivå 1 och uppåt inom varje övning", time: "Första till sista svar i passet", note: "" },
  procent: { area: "Procent", row: "Ett pass på ett steg", difficulty: "Steg 1–6", time: "Första till sista svar i passet", note: "" },
  brak: { area: "Bråk", row: "Ett pass på ett steg", difficulty: "Steg 1 och uppåt inom varje bana", time: "Första till sista svar i passet", note: "" },
  ekvationer: { area: "Ekvationer", row: "Ett pass på en nivå", difficulty: "Nivå 1–5", time: "Mätt tid per pussel, summerad", note: "" },
  koordinater: { area: "Koordinatsystem", row: "Ett pass på ett steg", difficulty: "Steg 1–6", time: "Första till sista svar i passet", note: "" },
  linjen: { area: "Funktioner och räta linjen", row: "Ett pass på ett steg", difficulty: "Steg 1–6", time: "Första till sista svar i passet", note: "" },
  tabelltestet: { area: "Multiplikationstabeller", row: "Ett genomfört test", difficulty: "Samma för alla test", time: "Snittid per fråga × antal frågor", note: "Enskilda frågor sparas inte." },
  braklabbet: { area: "Bråk", row: "En uppgift (alla försök)", difficulty: "Uppgiftsnummer", time: "Sparas inte", note: "Elevens svar finns i fliken Uppgifter." },
  kistan: { area: "Ekvationer", row: "En klarad nivå", difficulty: "Värld-nivå", time: "Sparas inte", note: "Bara bästa resultat per nivå sparas, därför saknas antal försök och rätt." },
  sannolikhet: { area: "Sannolikhet", row: "En nivå (bästa omgång)", difficulty: "Värld-nivå", time: "Sparas inte", note: `Antal rätt är bästa omgången av ${SANNOLIKHET_TASKS} uppgifter, inte alla försök.` },
  enheter: { area: "Geometri – enheter", row: "En färdighet (totalt)", difficulty: "Etapp 1–8", time: "Sparas inte", note: "Bara summor per färdighet sparas. Datum är senaste uppdatering." },
  mangdtraning: { area: "Bråk och procent", row: "Ett område (aktuell omgång)", difficulty: `${TASKS_PER_AREA} uppgifter i fast ordning`, time: "Start till senaste svar", note: "Börja om ersätter områdets tidigare resultat." },
  femsnabba: { area: "Aktuellt delkapitel", row: "En besvarad omgång", difficulty: "Grundläggande", time: "Sparas inte", note: "Förklaringsfrågor rättas inte automatiskt och räknas därför inte som rätt eller fel." },
};
export const gameArea = (game: GameKey) => META[game].area;
const MD_AREA: Record<string, string> = { brak_blandad: "Bråk", brak_decimal: "Bråk", forandringsfaktor: "Procent", procent_enheter: "Procent" };
const MODE: Partial<Record<GameKey, Record<string, string>>> = {
  algebra: { simplify: "Förenkla uttryck", both: "Förenkla och beräkna", evaluate: "Beräkna" },
  procent: { mangd: "Procenttriangeln", faktormangd: "Förändringsfaktor", triangel: "Procenttriangeln (äldre)", faktor: "Förändringsfaktor (äldre)" },
  brak: FOCUS_LABEL, ekvationer: { pussel: "Pussel" }, koordinater: { las: "Läs av punkten", mix: "MIX" },
  linjen: { m: "Hitta m", k: "Hitta k", ekv: "Skriv ekvationen", rita: "Rita linjen", parallell: "Parallella" },
};
const ERR: Record<string, string> = { priority: "prioriteringsfel", parenthesis: "parentesfel", swapped: "bytt plats på x och y", sign: "teckenfel", other: "annat fel", inverted: "k upp och ner", xintercept: "läste x-axeln", rise: "bara höjningen", same_m: "samma m i stället för samma k" };
const ATTEMPT_GAMES: GameKey[] = ["algebra", "procent", "brak", "ekvationer", "koordinater", "linjen"];
const levelWord = (game: GameKey) => (game === "algebra" || game === "ekvationer" ? "Nivå" : "Steg");

const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
/** Stable pseudonyms: the same student gets the same ID in every export, and the ID cannot be turned back into a name or account. */
export async function pseudonymize(ids: readonly string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids)];
  const hashes = await Promise.all(unique.map(async (id) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`mattebo-elev:${id}`)))));
  for (let len = 8; len < 64; len += 4) {
    const map = new Map(unique.map((id, i) => [id, `E-${hashes[i].slice(0, len).toUpperCase()}`]));
    if (new Set(map.values()).size === unique.length) return map;
  }
  return new Map(unique.map((id, i) => [id, `E-${hashes[i].toUpperCase()}`]));
}

const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
/** Swedish local time as sortable text, e.g. 2026-12-03 08:54:15. */
export function localTime(iso: unknown): string | null {
  if (typeof iso !== "string") return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  const p = Object.fromEntries(fmt.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}
const isDay = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
function stockholmMidnight(day: string, addDays = 0): string {
  const [y, m, d] = day.split("-").map(Number);
  const wall = Date.UTC(y, m - 1, d + addDays);
  const offset = (t: number) => Date.parse(`${localTime(new Date(t).toISOString())!.replace(" ", "T")}Z`) - t;
  return new Date(wall - offset(wall - offset(wall))).toISOString();
}
/** Whole Swedish days, both ends included. Returns an error text for an unusable interval. */
export function rangeBounds(from: string | null, to: string | null): Bounds | string {
  if (from && !isDay(from)) return "Startdatumet är inte ett giltigt datum.";
  if (to && !isDay(to)) return "Slutdatumet är inte ett giltigt datum.";
  if (from && to && from > to) return "Startdatumet måste vara före slutdatumet.";
  return { gte: from ? stockholmMidnight(from) : null, lt: to ? stockholmMidnight(to, 1) : null };
}
const inRange = (iso: unknown, b: Bounds) => typeof iso === "string" && !Number.isNaN(Date.parse(iso)) && (!b.gte || Date.parse(iso) >= Date.parse(b.gte)) && (!b.lt || Date.parse(iso) < Date.parse(b.lt));

type Pass = { user: string; game: GameKey; area: string; part: string; difficulty: string; start: string | null; end: string | null; attempts: number | null; correct: number | null; seconds: number | null; hints: number | null; extra: string };
type Item = { user: string; game: GameKey; area: string; part: string; difficulty: string; at: string | null; task: string; answer: string; correct: boolean | null; hint: boolean | null; error: string; seconds: number | null; extra: string };

const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" || typeof v === "boolean" ? String(v) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const sv = (n: number) => String(n).replace(".", ",");
const answerText = (v: unknown): string => (Array.isArray(v) ? v.map(answerText).join(" | ") : v && typeof v === "object" ? JSON.stringify(v) : str(v));
const secondsBetween = (a: string | null, b: string | null) => (a && b && Date.parse(b) > Date.parse(a) ? Math.round((Date.parse(b) - Date.parse(a)) / 1000) : null);

function collect(input: ExportInput, bounds: Bounds): { passes: Pass[]; items: Item[] } {
  const passes: Pass[] = [], items: Item[] = [];
  const known = new Set(input.students.map((s) => s.id));
  const rowsOf = (game: GameKey) => (input.rows[game] ?? []).filter((r) => known.has(str(r.user_id)));

  for (const game of ATTEMPT_GAMES) {
    const groups = new Map<string, Record<string, unknown>[]>();
    for (const r of rowsOf(game)) {
      const key = [r.user_id, r.session_id, r.mode, r.level].join("|");
      groups.set(key, [...(groups.get(key) ?? []), r]);
      const mode = str(r.mode), level = num(r.level);
      items.push({ user: str(r.user_id), game, area: META[game].area, part: MODE[game]?.[mode] ?? mode, difficulty: level === null ? "" : `${levelWord(game)} ${level + 1}`, at: str(r.created_at) || null,
        task: "", answer: "", correct: r.is_correct === true, hint: typeof r.hint_used === "boolean" ? r.hint_used : null, error: ERR[str(r.error_kind)] ?? str(r.error_kind), seconds: num(r.seconds_spent),
        extra: [num(r.streak) !== null && `svit ${r.streak}`, num(r.points) !== null && `poäng ${sv(num(r.points)!)}`, r.unsimplified === true && "ej förkortat", r.calculator_used === true && "miniräknare"].filter(Boolean).join(", ") });
    }
    for (const g of groups.values()) {
      const times = g.map((r) => str(r.created_at)).filter(Boolean).sort();
      const mode = str(g[0].mode), level = num(g[0].level), start = times[0] ?? null, end = times[times.length - 1] ?? null;
      const measured = g.some((r) => num(r.seconds_spent) !== null);
      const streak = Math.max(0, ...g.map((r) => num(r.streak) ?? 0)), points = g.reduce((s, r) => s + (num(r.points) ?? 0), 0);
      passes.push({ user: str(g[0].user_id), game, area: META[game].area, part: MODE[game]?.[mode] ?? mode, difficulty: level === null ? "" : `${levelWord(game)} ${level + 1}`, start, end,
        attempts: g.length, correct: g.filter((r) => r.is_correct === true).length, seconds: measured ? g.reduce((s, r) => s + (num(r.seconds_spent) ?? 0), 0) : secondsBetween(start, end),
        hints: "hint_used" in g[0] ? g.filter((r) => r.hint_used === true).length : null,
        extra: [streak > 0 && `längsta svit ${streak}`, game === "brak" && `poäng ${sv(Math.round(points * 100) / 100)}`].filter(Boolean).join(", ") });
    }
  }
  for (const r of rowsOf("tabelltestet")) {
    const total = num(r.total), avg = num(r.avg_time_ms);
    passes.push({ user: str(r.user_id), game: "tabelltestet", area: META.tabelltestet.area, part: r.input_mode === "voice" ? "Röst" : "Tangentbord", difficulty: "", start: null, end: str(r.created_at) || null, attempts: total, correct: num(r.score),
      seconds: total !== null && avg !== null ? Math.round((total * avg) / 100) / 10 : null, hints: null, extra: [r.passed === true ? "godkänt" : "ej godkänt", avg !== null && `snittid ${sv(Math.round(avg / 10) / 100)} s`].filter(Boolean).join(", ") });
  }
  const lab = new Map<string, Record<string, unknown>[]>();
  for (const r of rowsOf("braklabbet")) {
    const key = `${r.user_id}|${r.exercise_id}`;
    lab.set(key, [...(lab.get(key) ?? []), r]);
    items.push({ user: str(r.user_id), game: "braklabbet", area: META.braklabbet.area, part: "Jämförelseträning", difficulty: `Uppgift ${str(r.exercise_id)}`, at: str(r.answered_at) || null, task: `Uppgift ${str(r.exercise_id)}`, answer: str(r.answer),
      correct: r.is_correct === true, hint: r.hint_used === true, error: "", seconds: null, extra: num(r.attempt_number) !== null ? `försök ${r.attempt_number}` : "" });
  }
  for (const g of lab.values()) {
    const times = g.map((r) => str(r.answered_at)).filter(Boolean).sort();
    passes.push({ user: str(g[0].user_id), game: "braklabbet", area: META.braklabbet.area, part: "Jämförelseträning", difficulty: `Uppgift ${str(g[0].exercise_id)}`, start: times[0] ?? null, end: times[times.length - 1] ?? null,
      attempts: g.length, correct: g.filter((r) => r.is_correct === true).length, seconds: null, hints: g.filter((r) => r.hint_used === true).length, extra: "" });
  }
  for (const r of rowsOf("kistan")) passes.push({ user: str(r.user_id), game: "kistan", area: META.kistan.area, part: "Klarad nivå", difficulty: `Nivå ${str(r.level_id)}`, start: null, end: str(r.updated_at) || null, attempts: null, correct: null, seconds: null, hints: null,
    extra: `${num(r.stars) ?? 0} stjärnor, bästa ${num(r.best_moves) ?? 0} drag` });
  for (const r of rowsOf("sannolikhet")) passes.push({ user: str(r.user_id), game: "sannolikhet", area: META.sannolikhet.area, part: "Bästa omgång", difficulty: `Nivå ${str(r.level_id)}`, start: null, end: str(r.updated_at) || null,
    attempts: SANNOLIKHET_TASKS, correct: Math.min(SANNOLIKHET_TASKS, num(r.best_correct) ?? 0), seconds: null, hints: null, extra: `${num(r.stars) ?? 0} stjärnor` });
  for (const r of rowsOf("enheter")) {
    const p = parseGym(r.progress);
    STAGES.forEach((stage, i) => stage.skills.forEach((skill) => {
      const s = p.skills[skill.id];
      if (s && s.attempts > 0) passes.push({ user: str(r.user_id), game: "enheter", area: META.enheter.area, part: skill.label, difficulty: `Etapp ${i + 1}: ${stage.title}`, start: null, end: str(r.updated_at) || null,
        attempts: s.attempts, correct: Math.min(s.attempts, s.correct), seconds: null, hints: null, extra: `${s.mastered ? "behärskad" : "tränar"}, svit ${s.streak}` });
    }));
  }
  for (const r of rowsOf("mangdtraning")) {
    const mod = MODULES.find((m) => m.key === r.module);
    if (!mod) continue;
    for (const [key, a] of Object.entries(parseMd(r.areas, areaKeys(mod)))) {
      if (!a.results.length || !inRange(a.updatedAt, bounds)) continue;
      const title = mod.areas.find((x) => x.key === key)?.title ?? key, area = MD_AREA[key] ?? "Bråk och procent";
      passes.push({ user: str(r.user_id), game: "mangdtraning", area, part: title, difficulty: `Omgång ${a.attempt}`, start: a.startedAt, end: a.finishedAt ?? a.updatedAt, attempts: a.results.length, correct: a.results.filter(Boolean).length,
        seconds: secondsBetween(a.startedAt, a.finishedAt ?? a.updatedAt), hints: null, extra: a.finishedAt ? "klart" : `pågår, ${a.results.length} av ${TASKS_PER_AREA}` });
      a.results.forEach((ok, i) => items.push({ user: str(r.user_id), game: "mangdtraning", area, part: title, difficulty: `Omgång ${a.attempt}`, at: null, task: `Uppgift ${i + 1}`, answer: "", correct: ok, hint: null, error: "", seconds: null, extra: "" }));
    }
  }
  const rounds = new Map(input.rounds.map((r) => [r.id, r]));
  for (const r of rowsOf("femsnabba")) {
    const round = rounds.get(str(r.round_id)), title = round?.title ?? "Fem snabba", area = title.replace(/^\d+(\.\d+)*\s*/, "") || META.femsnabba.area;
    const questions = Array.isArray(round?.questions) ? (round!.questions as { prompt?: unknown }[]) : [];
    const answers = Array.isArray(r.answers) ? r.answers : [], marks = Array.isArray(r.correct) ? r.correct : [];
    passes.push({ user: str(r.user_id), game: "femsnabba", area, part: title, difficulty: "Grundläggande", start: null, end: str(r.created_at) || null, attempts: num(r.total), correct: num(r.score), seconds: null, hints: null, extra: r.reviewed_at ? "granskad av lärare" : "" });
    answers.forEach((a, i) => items.push({ user: str(r.user_id), game: "femsnabba", area, part: title, difficulty: "Grundläggande", at: str(r.created_at) || null, task: str(questions[i]?.prompt) || `Fråga ${i + 1}`, answer: answerText(a),
      correct: typeof marks[i] === "boolean" ? (marks[i] as boolean) : null, hint: null, error: "", seconds: null, extra: "" }));
  }
  return { passes, items };
}

const pct = (correct: number, attempts: number) => (attempts > 0 ? Math.round((correct / attempts) * 1000) / 10 : null);
type Sum = { rows: number; attempts: number; correct: number; first: string | null; last: string | null; games: Set<GameKey> };
const emptySum = (): Sum => ({ rows: 0, attempts: 0, correct: 0, first: null, last: null, games: new Set() });
function add(sum: Sum, p: Pass) {
  sum.rows++; sum.games.add(p.game);
  if (p.attempts !== null && p.correct !== null) { sum.attempts += p.attempts; sum.correct += p.correct; }
  for (const t of [p.start, p.end]) if (t) { if (!sum.first || t < sum.first) sum.first = t; if (!sum.last || t > sum.last) sum.last = t; }
}
const sumCells = (s: Sum): Cell[] => [s.rows, s.attempts, s.correct, s.attempts - s.correct, pct(s.correct, s.attempts), localTime(s.first), localTime(s.last)];
const yesNo = (v: boolean | null, missing = "") => (v === null ? missing : v ? "Ja" : "Nej");

/** Builds every sheet. Students without results stay in "Elever" with "Har resultat: Nej". */
export function buildExportSheets(input: ExportInput): Sheet[] {
  const bounds = rangeBounds(input.from, input.to);
  if (typeof bounds === "string") throw new Error(bounds);
  const { passes, items } = collect(input, bounds);
  const students = [...input.students].sort((a, b) => a.grade - b.grade || (input.pseudonyms.get(a.id) ?? "").localeCompare(input.pseudonyms.get(b.id) ?? ""));
  const grade = new Map(students.map((s) => [s.id, s.grade]));
  const names = new Map(students.map((s) => [s.id, s.name.trim() || "Elev"]));
  const who = (id: string): Cell[] => [input.pseudonyms.get(id) ?? "", ...(input.includeNames ? [names.get(id) ?? "Elev"] : []), grade.get(id) ?? null, `Åk ${grade.get(id) ?? ""}`];
  const idHeaders = ["Elev-ID", ...(input.includeNames ? ["Namn"] : []), "Årskurs", "Klass"], idWidths = [14, ...(input.includeNames ? [26] : []), 9, 8];
  const byWhen = <T extends { user: string; game: GameKey }>(list: T[], time: (x: T) => string | null) =>
    [...list].sort((a, b) => (grade.get(a.user)! - grade.get(b.user)!) || String(who(a.user)[0]).localeCompare(String(who(b.user)[0])) || a.game.localeCompare(b.game) || (time(a) ?? "").localeCompare(time(b) ?? ""));

  const perStudent = new Map<string, Sum>(), perArea = new Map<string, Sum>(), perGame = new Map<GameKey, { users: Set<string>; rows: number }>();
  for (const p of passes) {
    if (!perStudent.has(p.user)) perStudent.set(p.user, emptySum());
    add(perStudent.get(p.user)!, p);
    const key = `${p.user}|${p.area}`;
    if (!perArea.has(key)) perArea.set(key, emptySum());
    add(perArea.get(key)!, p);
    const g = perGame.get(p.game) ?? { users: new Set<string>(), rows: 0 };
    g.users.add(p.user); g.rows++; perGame.set(p.game, g);
  }
  const title = (g: GameKey) => GAME_RESULTS[g].title;
  const period = input.from || input.to ? `${input.from ?? "start"} till ${input.to ?? "idag"}` : "Hela historiken";
  return [
    { name: "Elever", headers: [...idHeaders, "Har resultat", "Antal spel", "Resultatrader", "Antal försök", "Antal rätt", "Antal fel", "Andel rätt (%)", "Första aktivitet", "Senaste aktivitet"], widths: [...idWidths, 13, 11, 13, 13, 11, 10, 14, 20, 20],
      rows: students.map((s) => { const sum = perStudent.get(s.id) ?? emptySum(); return [...who(s.id), sum.rows ? "Ja" : "Nej", sum.games.size, ...sumCells(sum)]; }) },
    { name: "Spel", headers: ["Spel-ID", "Spel", "Kunskapsområde", "En rad i Resultat är", "Svårighetsgrad", "Tidsåtgång", "Elever med resultat", "Resultatrader", "Kommentar"], widths: [14, 30, 26, 28, 32, 32, 18, 13, 70],
      rows: (Object.keys(GAME_RESULTS) as GameKey[]).map((g) => [g, title(g), META[g].area, META[g].row, META[g].difficulty, META[g].time, perGame.get(g)?.users.size ?? 0, perGame.get(g)?.rows ?? 0, META[g].note]) },
    { name: "Resultat", headers: [...idHeaders, "Spel", "Kunskapsområde", "Del eller läge", "Svårighetsgrad", "Start", "Slut", "Antal försök", "Antal rätt", "Antal fel", "Andel rätt (%)", "Tidsåtgång (s)", "Ledtrådar", "Övrigt"], widths: [...idWidths, 28, 26, 30, 26, 20, 20, 13, 11, 10, 14, 14, 10, 40],
      rows: byWhen(passes, (p) => p.end).map((p) => [...who(p.user), title(p.game), p.area, p.part, p.difficulty, localTime(p.start), localTime(p.end), p.attempts, p.correct,
        p.attempts !== null && p.correct !== null ? p.attempts - p.correct : null, p.attempts !== null && p.correct !== null ? pct(p.correct, p.attempts) : null, p.seconds, p.hints, p.extra]) },
    { name: "Kunskapsområden", headers: [...idHeaders, "Kunskapsområde", "Spel", "Resultatrader", "Antal försök", "Antal rätt", "Antal fel", "Andel rätt (%)", "Första aktivitet", "Senaste aktivitet"], widths: [...idWidths, 28, 50, 13, 13, 11, 10, 14, 20, 20],
      rows: [...perArea.entries()].map(([key, sum]) => ({ user: key.slice(0, key.indexOf("|")), area: key.slice(key.indexOf("|") + 1), sum }))
        .sort((a, b) => (grade.get(a.user)! - grade.get(b.user)!) || String(who(a.user)[0]).localeCompare(String(who(b.user)[0])) || a.area.localeCompare(b.area, "sv"))
        .map(({ user, area, sum }) => [...who(user), area, [...sum.games].map(title).join(", "), ...sumCells(sum)]) },
    { name: "Uppgifter", headers: [...idHeaders, "Spel", "Kunskapsområde", "Del eller läge", "Svårighetsgrad", "Tidpunkt", "Uppgift", "Elevsvar", "Rätt", "Ledtråd", "Feltyp", "Tid (s)", "Övrigt"], widths: [...idWidths, 28, 26, 30, 22, 20, 60, 50, 12, 9, 16, 9, 30],
      rows: byWhen(items, (i) => i.at).map((i) => [...who(i.user), title(i.game), i.area, i.part, i.difficulty, localTime(i.at), i.task, i.answer, yesNo(i.correct, "Ej rättat"), yesNo(i.hint), i.error, i.seconds, i.extra]) },
    { name: "Om exporten", headers: ["Uppgift", "Värde"], widths: [28, 110], rows: [
      ["Skapad", localTime(input.createdAt)], ["Årskurs", input.grade ? `Åk ${input.grade}` : "Alla årskurser (Åk 6–9)"], ["Period", period], ["Antal elever", students.length],
      ["Elever utan resultat", students.filter((s) => !perStudent.has(s.id)).length],
      ["Elev-ID", `Pseudonym. Samma elev har samma ID i varje export. ${input.includeNames ? "Filen innehåller elevnamn men" : "Filen innehåller inga namn och"} inga e-postadresser eller inloggningsuppgifter.`],
      ["Klass", "Mattebo har ingen klassindelning utöver årskurs, så klass och årskurs är samma."],
      ["Tider", "Svensk tid. I spel som bara sparar bästa resultat eller summor gäller perioden senaste uppdateringen."],
      ["Uppgifter", "En rad per sparat svar. Uppgiftstext och elevens svar finns bara för Fem snabba och Bråklabbets jämförelseträning; övriga spel sparar rätt eller fel, nivå, ledtråd och feltyp."],
      ["Summor", "Antal försök, rätt och fel räknas där spelet sparar dem. Se fliken Spel för vad varje rad betyder."],
    ] },
  ];
}
export const exportFileName = (grade: number | null, createdAt: string) => `mattebo-elevresultat-${grade ? `ak${grade}` : "alla"}-${(localTime(createdAt) ?? "").slice(0, 10)}.xlsx`;
