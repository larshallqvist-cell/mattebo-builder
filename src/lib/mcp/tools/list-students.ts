import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { teacherClient } from "../supabase";
import { nextResultOffset } from "../../gameResults";
export default defineTool({
  name: "list_class_students", title: "Elever per årskurs",
  description: "Läs en sida elevnamn och elev-ID:n i Åk 6–9 för resultatläsning. Inga e-postadresser. Följ next_offset för fler elever.",
  inputSchema: { grade: z.number().int().min(6).max(9).describe("Årskurs 6–9."), offset: z.number().int().min(0).default(0).describe("Sidans start, eller föregående next_offset."), limit: z.number().int().min(1).max(100).default(50).describe("Högst 100 elever per anrop.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ grade, offset, limit }, ctx) => {
    const client = await teacherClient(ctx);
    const { data, count, error } = await client.from("profiles").select("id,full_name,class_grade", { count: "exact" }).eq("class_grade", grade).order("id").range(offset, offset + limit - 1).abortSignal(ctx.signal);
    if (error || count === null) throw new ToolError("Kunde inte läsa klassens elever.");
    const students = (data ?? []).map((row) => ({ student_id: String(row.id), name: row.full_name || "Elev", grade: row.class_grade }));
    const result = { students, total: count, next_offset: nextResultOffset(offset, students.length, count) };
    return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
  },
});
