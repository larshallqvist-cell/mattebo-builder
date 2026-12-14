import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { GAME_KEYS, GAME_RESULTS, projectGameResult, nextResultOffset } from "../../gameResults";
import { teacherClient } from "../supabase";
export default defineTool({
  name: "read_game_results", title: "Elevens sparade spelresultat",
  description: "Läs en sida sparade resultat för en elev och ett internt spel. Returnerar namn och resultat, inte e-post, fritextsvar eller läraranteckningar. Följ next_offset tills null innan hela historiken sammanfattas.",
  inputSchema: {
    student_id: z.string().uuid().describe("student_id från list_class_students."), game: z.enum(GAME_KEYS).describe("Spel-ID från list_result_games."),
    offset: z.number().int().min(0).default(0).describe("Sidans start, eller föregående next_offset."), limit: z.number().int().min(1).max(100).default(50).describe("Högst 100 resultatrader per anrop."),
  }, annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ student_id, game, offset, limit }, ctx) => {
    const client = await teacherClient(ctx);
    const person = await client.from("profiles").select("id,full_name,class_grade").eq("id", student_id).in("class_grade", [6, 7, 8, 9]).abortSignal(ctx.signal).maybeSingle();
    if (person.error || !person.data) throw new ToolError("Eleven finns inte i en tillgänglig årskurs.");
    const config = GAME_RESULTS[game];
    let query = client.from(config.table).select(config.fields, { count: "exact" }).eq("user_id", student_id);
    for (const field of config.order) query = query.order(field, { ascending: !(field === "created_at" || field === "answered_at") });
    const { data, count, error } = await query.range(offset, offset + limit - 1).abortSignal(ctx.signal);
    if (error || count === null) throw new ToolError("Kunde inte läsa elevens spelresultat.");
    const rows = (data ?? []).map((row) => projectGameResult(game, row as unknown as Record<string, unknown>));
    const result = { student: { student_id, name: person.data.full_name || "Elev", grade: person.data.class_grade }, game, title: config.title, rows, total: count, next_offset: nextResultOffset(offset, rows.length, count),
      note: "En sida av sparade resultat, inte en fullständig sammanställning. Tomma resultat betyder inte att eleven har misslyckats. Nivåvärden återges som lagrade; algebra, procent, bråk, koordinater och linjen använder nollbaserade nivåindex. Inga provresultat från kalkylblad ingår." };
    return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
  },
});
