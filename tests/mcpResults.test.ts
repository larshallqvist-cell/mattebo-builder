import { test, expect, mock } from "bun:test";
let deny = false;
const reads: { table: string; fields: string; filters: [string, unknown][]; orders: string[]; range?: number[] }[] = [];
const client = {
  from(table: string) {
    const read = { table, fields: "", filters: [] as [string, unknown][], orders: [] as string[], range: undefined as number[] | undefined };
    reads.push(read);
    const result = () => table === "profiles" ? { data: [{ id: "fake-id", full_name: "Testnamn", class_grade: 6 }], count: 30, error: null } : { data: [{ id: "result-id", score: 18, total: 20, passed: true, email: "hemlig@example.invalid", teacher_note: "hemlig" }], count: 3, error: null };
    const query = {
      select(fields: string) { read.fields = fields; return query; },
      eq(key: string, value: unknown) { read.filters.push([key, value]); return query; },
      in(key: string, value: unknown) { read.filters.push([key, value]); return query; },
      order(key: string) { read.orders.push(key); return query; },
      range(start: number, end: number) { read.range = [start, end]; return query; },
      abortSignal() { return query; },
      async maybeSingle() { return { data: { id: "fake-id", full_name: "Testnamn", class_grade: 6 }, error: null }; },
      then(resolve: (value: unknown) => unknown) { return Promise.resolve(result()).then(resolve); },
    };
    return query;
  },
};
const actualAuth = await import("../src/lib/mcp/supabase");
mock.module("../src/lib/mcp/supabase", () => ({ ...actualAuth, teacherClient: async () => { if (deny) throw new Error("Lärarkonto krävs"); return client; } }));
const { default: students } = await import("../src/lib/mcp/tools/list-students");
const { default: games } = await import("../src/lib/mcp/tools/list-games");
const { default: results } = await import("../src/lib/mcp/tools/read-results");
const ctx = { signal: new AbortController().signal } as Parameters<typeof students.handler>[1];

test("alla tre fjärrverktyg avvisar ej godkänd lärare före resultatläsning", async () => {
  deny = true; reads.length = 0;
  await expect(students.handler({ grade: 6, offset: 0, limit: 50 }, ctx)).rejects.toThrow("Lärarkonto");
  await expect(games.handler({}, ctx)).rejects.toThrow("Lärarkonto");
  await expect(results.handler({ student_id: "fake-id", game: "tabelltestet", offset: 0, limit: 50 }, ctx)).rejects.toThrow("Lärarkonto");
  expect(reads).toHaveLength(0); deny = false;
});
test("klassläsning lämnar namn, inte e-post, och nästa sida använder returnerat antal", async () => {
  reads.length = 0;
  const response = await students.handler({ grade: 6, offset: 0, limit: 50 }, ctx);
  expect(reads[0].fields).toBe("id,full_name,class_grade");
  expect(reads[0].filters).toEqual([["class_grade", 6]]);
  expect(response.structuredContent).toMatchObject({ students: [{ name: "Testnamn" }], total: 30, next_offset: 1 });
});
test("resultatläsning filtrerar vald elev och skyddar privat fritext i svaret", async () => {
  reads.length = 0;
  const response = await results.handler({ student_id: "fake-id", game: "tabelltestet", offset: 0, limit: 50 }, ctx);
  const q = reads.find((r) => r.table === "tabelltest_results")!;
  expect(q.filters).toEqual([["user_id", "fake-id"]]);
  expect(q.orders).toEqual(["created_at", "id"]);
  expect(response.structuredContent).toMatchObject({ rows: [{ score: 18, total: 20, passed: true }], total: 3, next_offset: 1 });
  expect(JSON.stringify(response)).not.toContain("hemlig");
});
