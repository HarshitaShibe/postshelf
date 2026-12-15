import { describe, expect, it } from "vitest";
import { addDays, calendarSchema, contentCalendar, event, eventsOn, monthGrid, toIcs, upcoming, weekOf } from "./calendar";

describe("calendar", () => {
  it("builds Monday-first month grids", () => {
    const g = monthGrid("2026-12-15");
    expect(g[0][0]).toBe("2026-11-30"); // 1 Dec 2026 is a Tuesday
    expect(g.every((w) => w.length === 7)).toBe(true);
    expect(g.flat()).toContain("2026-12-31");
    expect(g.at(-1)!.at(-1)).toBe("2027-01-03");
    expect(weekOf("2026-12-15")).toEqual(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("puts multi-day events on every day, all-day first", () => {
    const trip = event("Trip", "2026-12-14", { end: "2026-12-16" });
    const call = event("Call", "2026-12-15", { time: "09:30" });
    expect(eventsOn([call, trip], "2026-12-15").map((e) => e.title)).toEqual(["Trip", "Call"]);
    expect(eventsOn([trip], "2026-12-17")).toEqual([]);
    expect(upcoming([call, trip], "2026-12-16").map((e) => e.title)).toEqual(["Trip"]);
  });

  it("rejects events that end before they start", () => {
    expect(calendarSchema.safeParse({ events: [event("x", "2026-12-15", { end: "2026-12-14" })] }).success).toBe(false);
    expect(calendarSchema.safeParse({ events: [event("x", "2026-13-01")] }).success).toBe(false);
  });

  it("exports .ics with escaped text and exclusive all-day ends", () => {
    const ics = toIcs("Plan", { events: [event("A, B; C", "2026-12-15", { end: "2026-12-16" }), event("Call", "2026-12-15", { time: "09:30" })] }, new Date("2026-12-15T00:00:00Z"));
    expect(ics).toContain("SUMMARY:A\\, B\\; C");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261215\r\nDTEND;VALUE=DATE:20261217");
    expect(ics).toContain("DTSTART:20261215T093000\r\nDTEND:20261215T103000");
  });

  it("dates templates from today", () => {
    const cal = contentCalendar("2026-12-15");
    expect(cal.events[0].date).toBe("2026-12-21"); // next Monday
    expect(calendarSchema.safeParse(cal).success).toBe(true);
  });
});
