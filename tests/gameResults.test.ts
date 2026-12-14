import { test, expect } from "bun:test";
import { GAME_KEYS, GAME_RESULTS, projectGameResult, nextResultOffset } from "../src/lib/gameResults";
import { assertTeacher } from "../src/lib/mcp/supabase";
import { loginReturnPath, oauthReturnPath } from "../src/lib/oauthReturnPath";

test("kopplingen avvisar elevkonton, indraget godkännande och misslyckad behörighetskontroll", async () => {
  for (const response of [{ data: false, error: null }, { data: null, error: null }, { data: true, error: { message: "failure" } }]) {
    await expect(assertTeacher({ rpc: async () => response })).rejects.toThrow("lärarkonto");
  }
  await assertTeacher({ rpc: async () => ({ data: true, error: null }) });
});
test("alla spel har en explicit fältlista utan elev-e-post, svar eller läraranteckningar", () => {
  for (const game of GAME_KEYS) {
    expect(GAME_RESULTS[game].fields).not.toContain("email");
    expect(GAME_RESULTS[game].fields.split(",")).not.toContain("answers");
    expect(GAME_RESULTS[game].fields).not.toContain("teacher_note");
    const projected = projectGameResult(game, { id: "a", score: 18, email: "private@example.invalid", answers: ["hemligt"], teacher_note: "hemligt", user_id: "secret" });
    expect(JSON.stringify(projected)).not.toContain("hemligt");
    expect(projected).not.toHaveProperty("email");
    expect(projected).not.toHaveProperty("user_id");
  }
  expect(projectGameResult("tabelltestet", { score: 18, total: 20, passed: true, avg_time_ms: 1600 })).toEqual({ score: 18, total: 20, passed: true, avg_time_ms: 1600 });
});
test("nästlade framsteg tar bara med kända matematikvärden", () => {
  const p = projectGameResult("enheter", { progress: { email: "private@example.invalid", rounds: 2, skills: { "cm-dm": { streak: 8, correct: 8, attempts: 8, mastered: true, email: "private@example.invalid" }, secret: { email: "private@example.invalid" } } } });
  expect(JSON.stringify(p)).not.toContain("private@");
  expect(p.progress).toMatchObject({ rounds: 2, skills: [{ id: "cm-dm", mastered: true }] });
  const md = projectGameResult("mangdtraning", { module: "ak6", areas: { secret: { email: "private@example.invalid" } } });
  expect(md.areas).toEqual([]);
});
test("sidvis läsning följer verkligt antal rader även vid lägre tjänstegräns", () => {
  expect(nextResultOffset(0, 20, 120)).toBe(20);
  expect(nextResultOffset(20, 20, 120)).toBe(40);
  expect(nextResultOffset(100, 20, 120)).toBeNull();
  expect(nextResultOffset(0, 0, 0)).toBeNull();
});
test("hela samtyckesadressen bevaras och farliga returadresser avvisas", () => {
  const path = "/.lovable/oauth/consent?authorization_id=abc&next=test#decision";
  expect(loginReturnPath(path)).toBe(path);
  expect(loginReturnPath("/braklabbet")).toBe("/braklabbet");
  for (const path of ["//outside.invalid", "/\\outside.invalid", "/\ninvalid", "https://outside.invalid", "/admin", "/.lovable/oauth/consent-extra", null]) expect(loginReturnPath(path)).toBe("/");
  expect(oauthReturnPath("/ak6?chapter=3#test")).toBe("/ak6?chapter=3#test");
});
