/** Read-only loading for the teacher's result export. Uses the signed-in teacher's own access (RLS); never writes. */
import { supabase } from "@/integrations/supabase/client";
import { GAME_RESULTS, type GameKey } from "./gameResults";
import { EXPORT_GRADES, RESULT_TIME, exportFields, type Bounds, type ExportRound, type ExportStudent } from "./resultExport";

type Row = Record<string, unknown>;
const PAGE = 1000;
const UNIQUE_ORDER: Partial<Record<GameKey, string[]>> = { kistan: ["user_id", "level_id"], sannolikhet: ["user_id", "level_id"], enheter: ["user_id"], mangdtraning: ["user_id", "module"] };

/** Reads every matching row: advances by the rows actually received and stops only on an empty page. */
async function readAll(build: () => any): Promise<Row[]> {
  const out: Row[] = [];
  for (;;) {
    const { data, error } = await build().range(out.length, out.length + PAGE - 1);
    if (error) throw new Error(error.message);
    if (!data?.length) return out;
    out.push(...(data as Row[]));
  }
}

export async function loadExportStudents(grade: number | null): Promise<ExportStudent[]> {
  const grades = grade ? [grade] : [...EXPORT_GRADES];
  const [directory, people] = await Promise.all([
    readAll(() => supabase.rpc("admin_student_directory").order("user_id")),
    readAll(() => supabase.from("profiles").select("id,full_name,class_grade").in("class_grade", grades).order("id")),
  ]);
  const students = new Set(directory.map((d) => String(d.user_id)));
  return people.filter((p) => students.has(String(p.id))).map((p) => ({ id: String(p.id), grade: Number(p.class_grade), name: typeof p.full_name === "string" ? p.full_name : "" }));
}

export async function loadExportRows(game: GameKey, bounds: Bounds, userIds: string[] | null): Promise<Row[]> {
  if (userIds && !userIds.length) return [];
  const time = RESULT_TIME[game], order = UNIQUE_ORDER[game] ?? [time, "id"];
  return readAll(() => {
    let q: any = supabase.from(GAME_RESULTS[game].table).select(exportFields(game));
    if (bounds.gte) q = q.gte(time, bounds.gte);
    if (bounds.lt) q = q.lt(time, bounds.lt);
    if (userIds && userIds.length <= 150) q = q.in("user_id", userIds);
    for (const column of order) q = q.order(column);
    return q;
  });
}

export async function loadExportRounds(): Promise<ExportRound[]> {
  const rows = await readAll(() => supabase.from("fem_snabba_rounds").select("id,title,questions").order("id"));
  return rows.map((r) => ({ id: String(r.id), title: typeof r.title === "string" ? r.title : "Fem snabba", questions: r.questions }));
}
