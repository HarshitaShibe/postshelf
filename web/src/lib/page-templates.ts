import { DOC_TEMPLATES, pageContentSchema } from "./pages";
import { blankSheet, budgetSheet, contentPlanSheet, readingTrackerSheet, sheetSchema } from "./sheets";
import { blankCalendar, calendarSchema, contentCalendar, studyPlan } from "./calendar";

export const PAGE_KINDS = ["doc", "sheet", "calendar"] as const;
export type PageKind = (typeof PAGE_KINDS)[number];

export const KIND_LABELS: Record<PageKind, { one: string; many: string; icon: string }> = {
  doc: { one: "Document", many: "Documents", icon: "📄" },
  sheet: { one: "Spreadsheet", many: "Spreadsheets", icon: "📊" },
  calendar: { one: "Calendar", many: "Calendars", icon: "🗓️" },
};

export interface Template {
  id: string;
  kind: PageKind;
  name: string;
  description: string;
  icon: string;
  title: string;
  /** `today` is YYYY-MM-DD, so calendar templates start from the current week. */
  content: (today: string) => unknown;
}

export const PAGE_TEMPLATES: Template[] = [
  ...DOC_TEMPLATES.map((t) => ({ ...t, kind: "doc" as const, content: () => t.blocks() })),
  { id: "sheet", kind: "sheet", name: "Blank spreadsheet", description: "Columns and rows. Paste from Excel or Google Sheets.", icon: "📊", title: "Untitled spreadsheet", content: () => blankSheet() },
  { id: "budget", kind: "sheet", name: "Budget", description: "Items, categories, amounts with a running total.", icon: "💰", title: "Budget", content: () => budgetSheet() },
  { id: "content-plan", kind: "sheet", name: "Content plan", description: "Ideas, status, publish dates and inspiration links.", icon: "🗒️", title: "Content plan", content: () => contentPlanSheet() },
  { id: "reading-tracker", kind: "sheet", name: "Reading tracker", description: "What to read, how long it takes, what's done.", icon: "📖", title: "Reading tracker", content: () => readingTrackerSheet() },
  { id: "calendar", kind: "calendar", name: "Blank calendar", description: "Month and week views. Click a day to add.", icon: "🗓️", title: "Calendar", content: () => blankCalendar() },
  { id: "content-calendar", kind: "calendar", name: "Content calendar", description: "Posting and engagement days for the next month.", icon: "📣", title: "Content calendar", content: (today) => contentCalendar(today) },
  { id: "study-plan", kind: "calendar", name: "Study plan", description: "Reading, practice, revision and exam days.", icon: "🎓", title: "Study plan", content: (today) => studyPlan(today) },
];

export function templateById(id: string | undefined): Template {
  return PAGE_TEMPLATES.find((t) => t.id === id) ?? PAGE_TEMPLATES[0];
}

export function isPageKind(v: unknown): v is PageKind {
  return typeof v === "string" && (PAGE_KINDS as readonly string[]).includes(v);
}

/** Validate a page's content for its kind. */
export function validateContent(kind: PageKind, content: unknown): { ok: true; value: unknown } | { ok: false } {
  const schema = kind === "doc" ? pageContentSchema : kind === "sheet" ? sheetSchema : calendarSchema;
  const r = schema.safeParse(content);
  return r.success ? { ok: true, value: r.data } : { ok: false };
}
