/** Shared window for the class calendar, post-it navigation and lesson timer. */
export const CALENDAR_LOOKAHEAD_DAYS = 42;

export const upcomingCalendarEvents = <T extends { date: Date; endDate: Date }>(
  events: T[],
  now: Date,
): T[] => {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() + CALENDAR_LOOKAHEAD_DAYS);
  return events.filter(e => e.endDate > now && e.date < cutoff).slice(0, 50);
};