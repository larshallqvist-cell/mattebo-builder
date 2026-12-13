export interface PickerStudent { id: string; name: string }
export type PickerGroup = "all" | "8A" | "8B";
export interface PickerDay { day: string; absent: string[]; drawn: string[] }

/** Use the whole class, not attendance or groups, so labels stay stable. */
export function pickerDisplayNames(students: PickerStudent[]): Map<string, string> {
  const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";
  const key = (name: string) => firstName(name).normalize("NFC").toLocaleLowerCase("sv-SE");
  const names = new Map<string, Set<string>>();
  for (const student of students) {
    const first = key(student.name);
    const full = student.name.trim().replace(/\s+/g, " ").normalize("NFC").toLocaleLowerCase("sv-SE");
    if (!names.has(first)) names.set(first, new Set());
    names.get(first)!.add(full);
  }
  // Identical full-name records cannot be distinguished by adding a surname.
  return new Map(students.map((student) => [student.id, (names.get(key(student.name))?.size ?? 0) > 1 ? student.name.trim() : firstName(student.name)]));
}

/** Studio keeps the same easing but finishes 1.8 seconds sooner. */
export function pickerTickDelay(index: number, studio = false): number {
  return (45 + Math.pow(index / 34, 3) * 520) * (studio ? 0.7099 : 1);
}

export function schoolDay(now = new Date()): string {
  return now.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
}

/** Profiles contain a full name, not a separate surname; use the final word. */
export function sortBySurname(students: PickerStudent[]): PickerStudent[] {
  const surname = (name: string) => name.trim().split(/\s+/).pop() ?? "";
  return [...students].sort((a, b) => surname(a.name).localeCompare(surname(b.name), "sv-SE") || a.name.localeCompare(b.name, "sv-SE") || a.id.localeCompare(b.id));
}

export function groupStudents(students: PickerStudent[], grade: number, group: PickerGroup): PickerStudent[] {
  const sorted = sortBySurname(students);
  if (grade !== 8 || group === "all") return sorted;
  const half = Math.ceil(sorted.length / 2);
  return group === "8A" ? sorted.slice(0, half) : sorted.slice(half);
}

export function lessonGroup(grade: number, events: { date: Date; endDate: Date; title: string; description?: string }[], now = new Date()): PickerGroup {
  if (grade !== 8) return "all";
  const current = events.find((e) => e.date <= now && now < e.endDate);
  if (!current) return "all";
  const text = `${current.title} ${current.description ?? ""}`.replace(/<[^>]*>/g, " ");
  const a = /\b8\s*A\b/i.test(text);
  const b = /\b8\s*B\b/i.test(text);
  return a !== b ? (a ? "8A" : "8B") : "all";
}

export function parsePickerDay(raw: string | null, day: string): PickerDay {
  const empty = { day, absent: [], drawn: [] };
  try {
    const value = JSON.parse(raw ?? "null");
    if (value?.day !== day) return empty;
    const ids = (v: unknown): string[] => Array.isArray(v) ? [...new Set(v.filter((id): id is string => typeof id === "string"))] : [];
    return { day, absent: ids(value.absent), drawn: ids(value.drawn) };
  } catch { return empty; }
}

export function drawStudent(students: PickerStudent[], state: PickerDay, random = Math.random): { student: PickerStudent; state: PickerDay; reshuffled: boolean } | null {
  const present = students.filter((s) => !state.absent.includes(s.id));
  if (!present.length) return null;
  let remaining = present.filter((s) => !state.drawn.includes(s.id));
  const reshuffled = remaining.length === 0;
  const drawn = reshuffled ? state.drawn.filter((id) => !present.some((s) => s.id === id)) : state.drawn;
  if (reshuffled) remaining = present;
  const student = remaining[Math.min(remaining.length - 1, Math.max(0, Math.floor(random() * remaining.length)))];
  if (!student) return null;
  return { student, state: { ...state, drawn: [...drawn, student.id] }, reshuffled };
}
/** Party colours for the Studio draw; all readable as large text on the white card. */
export const PARTY_COLORS = ["#d6336c", "#e8590c", "#2f9e44", "#1c7ed6", "#7048e8", "#0c8599"] as const;
const CONFETTI_COLORS = [...PARTY_COLORS, "#f2c230", "#5cbdb9"];

export interface ConfettiPiece { x: number; y: number; rotate: number; delay: number; size: number; ratio: number; round: boolean; color: string }

/** One burst of confetti: pieces fly up and out from the name, then fall. Decorative only. */
export function confettiPieces(burst: number, count = 54, random: () => number = Math.random): ConfettiPiece[] {
  if (burst <= 0) return [];
  return Array.from({ length: count }, (_, i) => ({
    x: Math.round((random() - 0.5) * 900),
    y: Math.round(120 + random() * 260),
    rotate: Math.round((random() - 0.5) * 1080),
    delay: Math.round(random() * 180),
    size: 8 + Math.round(random() * 8),
    ratio: 0.45 + random() * 0.9,
    round: random() < 0.25,
    color: CONFETTI_COLORS[(i + burst) % CONFETTI_COLORS.length],
  }));
}
