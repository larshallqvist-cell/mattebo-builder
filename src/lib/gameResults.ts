import { parseProgress as parseGym, SKILLS } from "./geometrigymmet";
import { parseProgress as parseMd, MODULES, areaKeys } from "./mangdtraning";

const attempts = "id,session_id,mode,level,is_correct,created_at";
export const GAME_RESULTS = {
  algebra: { title: "Algebra", table: "algebra_attempts", fields: attempts, order: ["created_at", "id"] },
  procent: { title: "Procent", table: "procent_attempts", fields: attempts + ",streak,hint_used", order: ["created_at", "id"] },
  brak: { title: "Bråkträning", table: "brak_attempts", fields: attempts + ",streak,streak_points,points,unsimplified,calculator_used,hint_used", order: ["created_at", "id"] },
  ekvationer: { title: "Ekvationspusslet", table: "ekvation_attempts", fields: attempts + ",error_kind,seconds_spent,hint_used", order: ["created_at", "id"] },
  koordinater: { title: "Koordinater", table: "koordinat_attempts", fields: attempts + ",streak,error_kind,hint_used", order: ["created_at", "id"] },
  linjen: { title: "Räta linjen", table: "linje_attempts", fields: attempts + ",streak,error_kind,hint_used", order: ["created_at", "id"] },
  tabelltestet: { title: "Tabelltestet", table: "tabelltest_results", fields: "id,score,total,avg_time_ms,passed,input_mode,created_at", order: ["created_at", "id"] },
  braklabbet: { title: "Bråklabbets jämförelseträning", table: "braklabbet_attempts", fields: "id,exercise_id,is_correct,attempt_number,hint_used,answered_at", order: ["answered_at", "id"] },
  kistan: { title: "Kistan", table: "kistan_progress", fields: "level_id,stars,best_moves,updated_at", order: ["level_id"] },
  sannolikhet: { title: "Sannolikhetslabbet", table: "sannolikhet_progress", fields: "level_id,stars,best_correct,updated_at", order: ["level_id"] },
  enheter: { title: "Geometrigymmet – Enheter", table: "geometrigymmet_progress", fields: "progress,mastered_count,updated_at", order: ["user_id"] },
  mangdtraning: { title: "Mängdträning", table: "mangdtraning_progress", fields: "module,areas,updated_at", order: ["module"] },
  femsnabba: { title: "Fem snabba", table: "fem_snabba_responses", fields: "id,round_id,score,total,created_at,reviewed_at", order: ["created_at", "id"] },
} as const;
export type GameKey = keyof typeof GAME_RESULTS;
export const GAME_KEYS = Object.keys(GAME_RESULTS) as [GameKey, ...GameKey[]];
type Json = null | string | number | boolean | Json[] | { [key: string]: Json };

/** Defense in depth: project only named metrics, never email, free-text answers or teacher notes. */
export function projectGameResult(game: GameKey, raw: Record<string, unknown>): Record<string, Json> {
  const out: Record<string, Json> = {};
  for (const field of GAME_RESULTS[game].fields.split(",")) {
    const value = raw[field];
    if (field === "progress") {
      const p = parseGym(value);
      out.progress = { rounds: p.rounds, totalCorrect: p.totalCorrect, points: p.points, bestRound: p.bestRound, timed: p.timed,
        skills: SKILLS.flatMap((skill) => p.skills[skill.id] ? [{ id: skill.id, label: skill.label, ...p.skills[skill.id] }] : []) };
    } else if (field === "areas") {
      const mod = MODULES.find((m) => m.key === raw.module);
      out.areas = mod ? Object.entries(parseMd(value, areaKeys(mod))).map(([id, a]) => ({ id, attempt: a.attempt, results: a.results, startedAt: a.startedAt, updatedAt: a.updatedAt, finishedAt: a.finishedAt })) : [];
    } else if (value === null || typeof value === "string" || typeof value === "boolean" || (typeof value === "number" && Number.isFinite(value))) {
      out[field] = value as null | string | boolean | number;
    }
  }
  return out;
}
export const nextResultOffset = (offset: number, received: number, total: number) =>
  received > 0 && offset + received < total ? offset + received : null;
