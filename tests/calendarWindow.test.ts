import { describe, expect, test } from "bun:test";
import { upcomingCalendarEvents } from "../src/lib/calendarWindow";

const lesson = (date: Date) => ({ date, endDate: new Date(date.getTime() + 3600000) });

describe("kalenderns sexveckorsfönster", () => {
  const now = new Date(2026, 11, 17, 23, 17);

  test("vecka 2 2027 visas redan den 17 december", () => {
    const week2 = [lesson(new Date(2027, 0, 11, 9)), lesson(new Date(2027, 0, 15, 9))];
    expect(upcomingCalendarEvents(week2, now)).toEqual(week2);
  });

  test("visar fram till sex veckor, men inte bortom gränsen", () => {
    const inside = lesson(new Date(2027, 0, 28, 23, 16));
    const outside = lesson(new Date(2027, 0, 28, 23, 17));
    expect(upcomingCalendarEvents([inside, outside], now)).toEqual([inside]);
  });

  test("pågående lektion behålls, avslutade döljs och högst 50 visas", () => {
    const ongoing = lesson(new Date(2026, 11, 17, 23));
    const ended = lesson(new Date(2026, 11, 17, 20));
    expect(upcomingCalendarEvents([ended, ongoing], now)).toEqual([ongoing]);
    expect(upcomingCalendarEvents(Array.from({ length: 60 }, () => ongoing), now)).toHaveLength(50);
  });
});