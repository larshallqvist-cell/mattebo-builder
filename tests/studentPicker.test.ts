import { describe, expect, test } from "bun:test";
import { drawStudent, groupStudents, lessonGroup, parsePickerDay, schoolDay, pickerTickDelay, pickerDisplayNames } from "../src/lib/studentPicker";

const students = [
  { id: "1", name: "Anna Öberg" }, { id: "2", name: "Zara Andersson" },
  { id: "3", name: "Bo Berg" }, { id: "4", name: "Carl Åberg" },
  { id: "5", name: "Eva Svensson" },
];
describe("glasspinneburken", () => {
  test("unika förnamn visas utan efternamn", () => {
    expect(pickerDisplayNames(students).get("1")).toBe("Anna");
    expect(pickerDisplayNames([{ id: "a", name: "  Anna-Lisa  Berg " }]).get("a")).toBe("Anna-Lisa");
  });
  test("två Elsa med samma efternamnsinitial får hela namnet", () => {
    const names = pickerDisplayNames([{ id: "a", name: "Elsa Svensson" }, { id: "b", name: "Elsa Sandberg" }, { id: "c", name: "Bo Berg" }]);
    expect(names.get("a")).toBe("Elsa Svensson");
    expect(names.get("b")).toBe("Elsa Sandberg");
    expect(names.get("c")).toBe("Bo");
  });
  test("dubbla poster med samma fullständiga namn ger inte falsk förnamnskrock", () => {
    const names = pickerDisplayNames([{ id: "a", name: "Max Hurtig" }, { id: "b", name: " max  hurtig " }]);
    expect(names.get("a")).toBe("Max");
    expect(names.get("b")).toBe("max");
  });
  test("förnamnskrockar upptäcks även med olika versaler och extra mellanslag", () => {
    const names = pickerDisplayNames([{ id: "a", name: " Elsa Svensson " }, { id: "b", name: "elsa  Sandberg" }]);
    expect(names.get("a")).toBe("Elsa Svensson");
    expect(names.get("b")).toBe("elsa  Sandberg");
  });
  test("Studio-snurren är 1,5–2 sekunder kortare och bromsar fortfarande in", () => {
    const total = (studio: boolean) => Array.from({ length: 35 }, (_, i) => pickerTickDelay(i, studio)).reduce((a, b) => a + b, 0);
    expect(total(false) - total(true)).toBeGreaterThanOrEqual(1500);
    expect(total(false) - total(true)).toBeLessThanOrEqual(2000);
    expect(pickerTickDelay(34, true)).toBeGreaterThan(pickerTickDelay(0, true));
  });
  test("8A är första halvan på efternamn, 8B resten, med svensk sortering", () => {
    expect(groupStudents(students, 8, "8A").map((s) => s.id)).toEqual(["2", "3", "5"]);
    expect(groupStudents(students, 8, "8B").map((s) => s.id)).toEqual(["4", "1"]);
  });
  test("årskurs 6, 7 och 9 använder hela klassen", () => {
    for (const grade of [6, 7, 9]) expect(groupStudents(students, grade, "8A")).toHaveLength(5);
    expect(groupStudents(students, 8, "all")).toHaveLength(5);
  });
  test("bara pågående lektion förväljer grupp från titel eller beskrivning", () => {
    const now = new Date("2026-11-30T09:30:00Z");
    const event = { date: new Date("2026-11-30T09:00:00Z"), endDate: new Date("2026-11-30T10:00:00Z"), title: "Matematik 8A" };
    expect(lessonGroup(8, [event], now)).toBe("8A");
    expect(lessonGroup(8, [{ ...event, title: "Matematik", description: "<b>8B</b>" }], now)).toBe("8B");
    expect(lessonGroup(8, [event], event.endDate)).toBe("all");
    expect(lessonGroup(8, [event], new Date("2026-11-30T08:59:00Z"))).toBe("all");
    expect(lessonGroup(8, [{ ...event, title: "8A och 8B" }], now)).toBe("all");
  });
  test("alla närvarande dras en gång före omblandning", () => {
    let state = { day: "2026-11-30", absent: ["1"], drawn: [] as string[] };
    const ids: string[] = [];
    for (let i = 0; i < 4; i++) {
      const result = drawStudent(students, state, () => 0);
      expect(result?.reshuffled).toBe(false);
      if (!result) throw new Error("Missing student");
      ids.push(result.student.id); state = result.state;
    }
    expect(new Set(ids).size).toBe(4);
    expect(ids).not.toContain("1");
    expect(drawStudent(students, state, () => 0)?.reshuffled).toBe(true);
  });
  test("inga drag om alla är frånvarande", () => {
    expect(drawStudent(students, { day: "d", absent: students.map((s) => s.id), drawn: [] })).toBeNull();
  });
  test("sparade drag och frånvaro återställs nästa skoldag", () => {
    const raw = JSON.stringify({ day: "2026-11-30", absent: ["1"], drawn: ["2"] });
    expect(parsePickerDay(raw, "2026-11-30").drawn).toEqual(["2"]);
    expect(parsePickerDay(raw, "2026-12-01")).toEqual({ day: "2026-12-01", absent: [], drawn: [] });
    expect(schoolDay(new Date("2026-11-30T23:30:00Z"))).toBe("2026-12-01");
  });
  test("gruppbyte behåller dragna elever, omblandning påverkar bara vald grupp", () => {
    const group = groupStudents(students, 8, "8A");
    const result = drawStudent(group, { day: "d", absent: [], drawn: ["2", "3", "5", "4"] }, () => 0);
    expect(result?.state.drawn).toEqual(["4", "2"]);
  });
});
import { confettiPieces as _confetti, PARTY_COLORS as _party } from "../src/lib/studentPicker";
test("konfetti: inget före första draget, sedan en skur i partyfärger", () => {
  expect(_confetti(0)).toEqual([]);
  const pieces = _confetti(1);
  expect(pieces.length).toBe(54);
  expect(new Set(pieces.map((p) => p.color)).size).toBeGreaterThan(_party.length);
  expect(pieces.every((p) => p.y > 0 && p.size >= 8)).toBe(true);
});
