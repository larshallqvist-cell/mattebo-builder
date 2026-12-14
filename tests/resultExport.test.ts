import { describe, expect, test } from "bun:test";
import { buildExportSheets, exportFields, exportFileName, localTime, pseudonymize, rangeBounds, type ExportInput } from "../src/lib/resultExport";

const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222", TEACHER = "99999999-9999-9999-9999-999999999999";
async function input(extra: Partial<ExportInput> = {}): Promise<ExportInput> {
  return {
    students: [{ id: A, grade: 7, name: "Anna Ek" }, { id: B, grade: 6, name: "Bo Al" }], pseudonyms: await pseudonymize([A, B]), rounds: [{ id: "r1", title: "3.1 Proportionalitet", questions: [{ prompt: "Fråga ett?" }, { prompt: "Varför?" }] }],
    grade: null, from: null, to: null, createdAt: "2026-12-14T19:00:00Z", includeNames: true,
    rows: {
      procent: [
        { user_id: A, session_id: "s1", mode: "mangd", level: 1, is_correct: true, hint_used: false, streak: 1, created_at: "2026-12-01T08:00:00Z" },
        { user_id: A, session_id: "s1", mode: "mangd", level: 1, is_correct: false, hint_used: true, streak: 0, created_at: "2026-12-01T08:01:30Z" },
        { user_id: A, session_id: "s1", mode: "mangd", level: 1, is_correct: true, hint_used: false, streak: 1, created_at: "2026-12-01T08:02:00Z" },
        { user_id: A, session_id: "s1", mode: "mangd", level: 1, is_correct: true, hint_used: false, streak: 2, created_at: "2026-12-01T08:03:00Z" },
        { user_id: TEACHER, session_id: "s9", mode: "mangd", level: 0, is_correct: true, created_at: "2026-12-01T08:00:00Z" },
      ],
      femsnabba: [{ user_id: A, round_id: "r1", score: 1, total: 1, created_at: "2026-12-02T09:00:00Z", reviewed_at: null, answers: ["12", "För att …"], correct: [true, null] }],
    },
    ...extra,
  };
}
const sheet = (sheets: ReturnType<typeof buildExportSheets>, name: string) => sheets.find((s) => s.name === name)!;
const col = (s: ReturnType<typeof sheet>, header: string) => s.headers.indexOf(header);

describe("resultatexport", () => {
  test("pseudonymer är stabila, unika och avslöjar inte kontots id", async () => {
    const a = await pseudonymize([A, B]), b = await pseudonymize([B, A]);
    expect(a.get(A)).toBe(b.get(A)!);
    expect(a.get(A)).not.toBe(a.get(B)!);
    expect(a.get(A)).toMatch(/^E-[0-9A-F]{8}$/);
    expect(A.replace(/-/g, "").toUpperCase()).not.toContain(a.get(A)!.slice(2));
  });
  test("flikarna finns och elever utan resultat är med", async () => {
    const sheets = buildExportSheets(await input());
    expect(sheets.map((s) => s.name)).toEqual(["Elever", "Spel", "Resultat", "Kunskapsområden", "Uppgifter", "Om exporten"]);
    const elever = sheet(sheets, "Elever");
    expect(elever.rows.length).toBe(2);
    const bo = elever.rows.find((r) => r[col(elever, "Namn")] === "Bo Al")!;
    expect(bo[col(elever, "Har resultat")]).toBe("Nej");
    expect(bo[col(elever, "Årskurs")]).toBe(6);
  });
  test("ett pass räknar försök, rätt, fel, procent, tid och ledtrådar", async () => {
    const res = sheet(buildExportSheets(await input()), "Resultat");
    const row = res.rows.find((r) => r[col(res, "Spel")] === "Procent")!;
    expect(row[col(res, "Antal försök")]).toBe(4);
    expect(row[col(res, "Antal rätt")]).toBe(3);
    expect(row[col(res, "Antal fel")]).toBe(1);
    expect(row[col(res, "Andel rätt (%)")]).toBe(75);
    expect(row[col(res, "Tidsåtgång (s)")]).toBe(180);
    expect(row[col(res, "Ledtrådar")]).toBe(1);
    expect(row[col(res, "Svårighetsgrad")]).toBe("Steg 2");
    expect(row[col(res, "Start")]).toBe("2026-12-01 09:00:00");
  });
  test("resultat från konton utanför elevlistan tas aldrig med", async () => {
    const sheets = buildExportSheets(await input());
    expect(sheet(sheets, "Resultat").rows.length).toBe(2);
    expect(sheet(sheets, "Uppgifter").rows.length).toBe(6);
  });
  test("enskilda frågor och elevsvar följer med, orättade svar markeras", async () => {
    const upp = sheet(buildExportSheets(await input()), "Uppgifter");
    const fem = upp.rows.filter((r) => r[col(upp, "Spel")] === "Fem snabba");
    expect(fem.map((r) => [r[col(upp, "Uppgift")], r[col(upp, "Elevsvar")], r[col(upp, "Rätt")]])).toEqual([["Fråga ett?", "12", "Ja"], ["Varför?", "För att …", "Ej rättat"]]);
    expect(fem[0][col(upp, "Kunskapsområde")]).toBe("Proportionalitet");
  });
  test("utan namn finns ingen namnkolumn och inga namn i filen", async () => {
    const sheets = buildExportSheets(await input({ includeNames: false }));
    const text = JSON.stringify(sheets);
    expect(text).not.toContain("Anna Ek");
    expect(sheet(sheets, "Elever").headers).not.toContain("Namn");
  });
  test("e-post, läraranteckningar och konto-id hämtas eller skrivs aldrig", async () => {
    for (const game of ["algebra", "femsnabba", "braklabbet", "tabelltestet"] as const) expect(exportFields(game)).not.toMatch(/email|teacher_note|\*/);
    expect(JSON.stringify(buildExportSheets(await input()))).not.toContain(A);
  });
  test("datumintervall gäller hela svenska dagar och ogiltiga intervall stoppas", () => {
    expect(rangeBounds("2026-12-01", "2026-12-01")).toEqual({ gte: "2026-11-30T23:00:00.000Z", lt: "2026-12-01T23:00:00.000Z" });
    expect(rangeBounds("2026-06-01", null)).toEqual({ gte: "2026-05-31T22:00:00.000Z", lt: null });
    expect(typeof rangeBounds("2026-12-02", "2026-12-01")).toBe("string");
    expect(typeof rangeBounds("i går", null)).toBe("string");
    expect(rangeBounds(null, null)).toEqual({ gte: null, lt: null });
  });
  test("tider och filnamn skrivs i svensk tid", () => {
    expect(localTime("2026-07-01T22:30:00Z")).toBe("2026-07-02 00:30:00");
    expect(exportFileName(7, "2026-12-14T23:30:00Z")).toBe("mattebo-elevresultat-ak7-2026-12-15.xlsx");
    expect(exportFileName(null, "2026-12-14T10:00:00Z")).toBe("mattebo-elevresultat-alla-2026-12-14.xlsx");
  });
});
