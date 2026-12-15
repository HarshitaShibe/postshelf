import { z } from "zod";
import { newBlockId } from "./pages";

export const EVENT_COLORS = ["accent", "blue", "green", "amber", "rose", "slate"] as const;
export type EventColor = (typeof EVENT_COLORS)[number];

export interface CalEvent {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** Last day, for events over several days. */
  end?: string;
  /** HH:MM, 24-hour. Absent for all-day events. */
  time?: string;
  color?: EventColor;
  note?: string;
  done?: boolean;
}

export interface Calendar {
  events: CalEvent[];
}

export const MAX_EVENTS = 2000;
const dateRe = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

const eventSchema = z
  .object({
    id: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/),
    title: z.string().max(200),
    date: z.string().regex(dateRe),
    end: z.string().regex(dateRe).optional(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    color: z.enum(EVENT_COLORS).optional(),
    note: z.string().max(2000).optional(),
    done: z.boolean().optional(),
  })
  .refine((e) => !e.end || e.end >= e.date, { message: "Ends before it starts" });

export const calendarSchema = z.object({ events: z.array(eventSchema).max(MAX_EVENTS) });

export function parseCalendar(raw: unknown): Calendar {
  const r = raw && typeof raw === "object" ? (raw as { events?: unknown }) : {};
  const events: CalEvent[] = [];
  for (const e of Array.isArray(r.events) ? r.events.slice(0, MAX_EVENTS) : []) {
    const p = eventSchema.safeParse(e);
    if (p.success) events.push(p.data);
  }
  return { events };
}

export function event(title: string, date: string, extra: Partial<CalEvent> = {}): CalEvent {
  return { id: newBlockId(), title, date, ...extra };
}

// ---------------------------------------------------------------------------
// Dates as YYYY-MM-DD strings in local time: no time-zone surprises.
// ---------------------------------------------------------------------------
export function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fromIso(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = fromIso(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}

export function addMonths(s: string, n: number): string {
  const d = fromIso(s);
  return iso(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

/** Monday-first weeks covering the month that contains `s`: 4 to 6 rows of 7 days. */
export function monthGrid(s: string): string[][] {
  const d = fromIso(s);
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  let day = addDays(iso(first), -offset);
  const weeks: string[][] = [];
  const month = first.getMonth();
  do {
    const week: string[] = [];
    for (let i = 0; i < 7; i++) {
      week.push(day);
      day = addDays(day, 1);
    }
    weeks.push(week);
  } while (fromIso(day).getMonth() === month);
  return weeks;
}

export function weekOf(s: string): string[] {
  const d = fromIso(s);
  const start = addDays(s, -((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Events on a day (multi-day events appear on each day), timed ones in time order after all-day ones. */
export function eventsOn(events: CalEvent[], day: string): CalEvent[] {
  return events
    .filter((e) => e.date === day || (e.end && e.date <= day && day <= e.end))
    .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title));
}

/** Events from `from` onwards, in date order, for the agenda. */
export function upcoming(events: CalEvent[], from: string, limit = 100): CalEvent[] {
  return events
    .filter((e) => (e.end ?? e.date) >= from)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""))
    .slice(0, limit);
}

export function formatDay(s: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }): string {
  return fromIso(s).toLocaleDateString("en", opts);
}

export function formatTime(t?: string): string {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });
}

function icsText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** An .ics file any calendar app can import. Timed events are floating local times (1 hour). */
export function toIcs(title: string, cal: Calendar, stamp = new Date()): string {
  const dt = stamp.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Postshelf//Pages//EN", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${icsText(title || "Calendar")}`];
  for (const e of cal.events) {
    const d = e.date.replace(/-/g, "");
    lines.push("BEGIN:VEVENT", `UID:${e.id}@postshelf`, `DTSTAMP:${dt}`);
    if (e.time) {
      const t = e.time.replace(":", "") + "00";
      const endH = String(Math.min(23, Number(e.time.slice(0, 2)) + 1)).padStart(2, "0");
      lines.push(`DTSTART:${d}T${t}`, `DTEND:${(e.end ?? e.date).replace(/-/g, "")}T${endH}${e.time.slice(3)}00`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${addDays(e.end ?? e.date, 1).replace(/-/g, "")}`);
    }
    lines.push(`SUMMARY:${icsText(e.title || "Untitled")}`);
    if (e.note) lines.push(`DESCRIPTION:${icsText(e.note)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

export function toMarkdownAgenda(title: string, cal: Calendar): string {
  const out = title.trim() ? [`# ${title.trim()}`, ""] : [];
  const sorted = [...cal.events].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
  for (const e of sorted) {
    const when = `${e.date}${e.end && e.end !== e.date ? ` to ${e.end}` : ""}${e.time ? ` ${e.time}` : ""}`;
    out.push(`- [${e.done ? "x" : " "}] ${when} — ${e.title || "Untitled"}${e.note ? `: ${e.note.replace(/\n/g, " ")}` : ""}`);
  }
  return out.join("\n") + "\n";
}

// ---------------------------------------------------------------------------
// Templates, dated from today.
// ---------------------------------------------------------------------------
function nextWeekday(from: string, weekday: number): string {
  const d = fromIso(from);
  return addDays(from, (weekday - d.getDay() + 7) % 7);
}

export function blankCalendar(): Calendar {
  return { events: [] };
}

export function contentCalendar(today: string): Calendar {
  const mon = nextWeekday(today, 1);
  const thu = nextWeekday(today, 4);
  const events: CalEvent[] = [];
  for (let w = 0; w < 4; w++) {
    events.push(event("Post: idea from my library", addDays(mon, w * 7), { time: "09:00", color: "accent" }));
    events.push(event("Engage: comment on 5 posts", addDays(thu, w * 7), { color: "green" }));
  }
  events.push(event("Monthly review: what worked?", addDays(mon, 27), { color: "amber" }));
  return { events };
}

export function studyPlan(today: string): Calendar {
  const start = nextWeekday(today, 1);
  return {
    events: [
      event("Read: chapter 1", start, { color: "blue" }),
      event("Practice problems", addDays(start, 2), { color: "green" }),
      event("Revise notes", addDays(start, 4), { color: "amber" }),
      event("Mock test", addDays(start, 6), { time: "10:00", color: "rose" }),
      event("Exam week", addDays(start, 21), { end: addDays(start, 25), color: "rose" }),
    ],
  };
}
