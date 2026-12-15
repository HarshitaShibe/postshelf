import { z } from "zod";
import { newBlockId } from "./pages";

export const COLUMN_TYPES = ["text", "number", "date", "checkbox", "select", "url"] as const;
export type ColumnType = (typeof COLUMN_TYPES)[number];
export const TOTALS = ["none", "sum", "avg", "min", "max", "count"] as const;
export type Total = (typeof TOTALS)[number];

export const COLUMN_LABELS: Record<ColumnType, string> = {
  text: "Text",
  number: "Number",
  date: "Date",
  checkbox: "Checkbox",
  select: "Select",
  url: "Link",
};

export type Cell = string | number | boolean | null;

export interface Column {
  id: string;
  name: string;
  type: ColumnType;
  options?: string[];
  total?: Total;
}

export interface Row {
  id: string;
  cells: Record<string, Cell>;
}

export interface Sheet {
  columns: Column[];
  rows: Row[];
}

export const MAX_COLUMNS = 50;
export const MAX_ROWS = 2000;
export const MAX_CELL = 2000;

const idRe = /^[A-Za-z0-9_-]{1,32}$/;
const columnSchema = z.object({
  id: z.string().regex(idRe),
  name: z.string().max(100),
  type: z.enum(COLUMN_TYPES),
  options: z.array(z.string().max(60)).max(50).optional(),
  total: z.enum(TOTALS).optional(),
});
const cellSchema = z.union([z.string().max(MAX_CELL), z.number().finite(), z.boolean(), z.null()]);
const rowSchema = z.object({ id: z.string().regex(idRe), cells: z.record(z.string().regex(idRe), cellSchema) });

export const sheetSchema = z.object({
  columns: z.array(columnSchema).max(MAX_COLUMNS),
  rows: z.array(rowSchema).max(MAX_ROWS),
});

/** Read stored content defensively: anything invalid is dropped, never thrown. */
export function parseSheet(raw: unknown): Sheet {
  const r = raw && typeof raw === "object" ? (raw as { columns?: unknown; rows?: unknown }) : {};
  const columns: Column[] = [];
  for (const c of Array.isArray(r.columns) ? r.columns.slice(0, MAX_COLUMNS) : []) {
    const p = columnSchema.safeParse(c);
    if (p.success) columns.push(p.data);
  }
  const rows: Row[] = [];
  for (const row of Array.isArray(r.rows) ? r.rows.slice(0, MAX_ROWS) : []) {
    const p = rowSchema.safeParse(row);
    if (p.success) rows.push(p.data);
  }
  return { columns, rows };
}

export function column(name: string, type: ColumnType = "text", extra: Partial<Column> = {}): Column {
  return { id: newBlockId(), name, type, ...extra };
}

export function row(cells: Record<string, Cell> = {}): Row {
  return { id: newBlockId(), cells };
}

/** Turn whatever is in a cell into the right value for a column type. */
export function coerce(type: ColumnType, v: Cell | undefined): Cell {
  if (v === undefined || v === null || v === "") return type === "checkbox" ? false : null;
  switch (type) {
    case "number": {
      if (typeof v === "number") return v;
      const n = Number(String(v).replace(/[,\s₹$€£]/g, ""));
      return Number.isFinite(n) ? n : null;
    }
    case "checkbox":
      return typeof v === "boolean" ? v : /^(true|yes|y|1|x|✓|done)$/i.test(String(v).trim());
    case "date": {
      const s = String(v).trim();
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
    }
    default:
      return String(v).slice(0, MAX_CELL);
  }
}

/** Text shown for a cell (and used for sorting, search and CSV). */
export function display(col: Column, v: Cell | undefined): string {
  if (v === undefined || v === null) return "";
  if (col.type === "checkbox") return v ? "Yes" : "No";
  if (col.type === "number" && typeof v === "number") return formatNumber(v);
  if (col.type === "date" && typeof v === "string") {
    const d = new Date(`${v}T00:00:00`);
    return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });
  }
  return String(v);
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en", { maximumFractionDigits: 2 });
}

function compare(a: Cell | undefined, b: Cell | undefined): number {
  const ea = a === null || a === undefined || a === "";
  const eb = b === null || b === undefined || b === "";
  if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1; // empty cells last
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(b) - Number(a);
  return String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "base" });
}

export interface SheetView {
  sort?: { columnId: string; dir: "asc" | "desc" };
  query?: string;
}

/** Rows as shown: filtered by a search across all cells, then sorted (stable). */
export function viewRows(sheet: Sheet, view: SheetView): Row[] {
  const q = view.query?.trim().toLowerCase();
  let rows = q
    ? sheet.rows.filter((r) => sheet.columns.some((c) => display(c, r.cells[c.id]).toLowerCase().includes(q)))
    : sheet.rows;
  const s = view.sort;
  if (s && sheet.columns.some((c) => c.id === s.columnId)) {
    const dir = s.dir === "asc" ? 1 : -1;
    rows = rows
      .map((r, i) => ({ r, i }))
      .sort((x, y) => {
        const a = x.r.cells[s.columnId];
        const b = y.r.cells[s.columnId];
        const empty = (v: Cell | undefined) => v === null || v === undefined || v === "";
        if (empty(a) !== empty(b)) return empty(a) ? 1 : -1; // empty last in both directions
        return compare(a, b) * dir || x.i - y.i;
      })
      .map((x) => x.r);
  }
  return rows;
}

export function total(col: Column, rows: Row[]): string | null {
  const t = col.total ?? "none";
  if (t === "none") return null;
  const vals = rows.map((r) => r.cells[col.id]);
  if (t === "count") {
    const n = col.type === "checkbox" ? vals.filter((v) => v === true).length : vals.filter((v) => v !== null && v !== undefined && v !== "").length;
    return `${n}`;
  }
  const nums = vals.filter((v): v is number => typeof v === "number");
  if (nums.length === 0) return "–";
  const sum = nums.reduce((a, b) => a + b, 0);
  const v = t === "sum" ? sum : t === "avg" ? sum / nums.length : t === "min" ? Math.min(...nums) : Math.max(...nums);
  return formatNumber(v);
}

export const TOTAL_LABELS: Record<Total, string> = { none: "None", sum: "Sum", avg: "Average", min: "Min", max: "Max", count: "Count" };

function csvField(s: string): string {
  // Leading = + - @ would run as a formula in spreadsheet apps.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(sheet: Sheet): string {
  const raw = (c: Column, v: Cell | undefined) => (v === null || v === undefined ? "" : c.type === "checkbox" ? (v ? "TRUE" : "FALSE") : String(v));
  const lines = [sheet.columns.map((c) => csvField(c.name)).join(",")];
  for (const r of sheet.rows) lines.push(sheet.columns.map((c) => csvField(raw(c, r.cells[c.id]))).join(","));
  return lines.join("\r\n") + "\r\n";
}

export function toMarkdownTable(title: string, sheet: Sheet): string {
  const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
  const out = title.trim() ? [`# ${title.trim()}`, ""] : [];
  if (!sheet.columns.length) return out.join("\n") + "\n";
  out.push(`| ${sheet.columns.map((c) => esc(c.name || " ")).join(" | ")} |`, `| ${sheet.columns.map(() => "---").join(" | ")} |`);
  for (const r of sheet.rows) out.push(`| ${sheet.columns.map((c) => esc(display(c, r.cells[c.id]))).join(" | ")} |`);
  return out.join("\n") + "\n";
}

/** Parse text pasted from Excel / Google Sheets (tab-separated) or CSV into a grid of strings. */
export function parseGrid(text: string): string[][] {
  const src = text.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  if (!src) return [];
  const sep = src.includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let rowArr: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === "") quoted = true;
    else if (ch === sep) {
      rowArr.push(field);
      field = "";
    } else if (ch === "\n") {
      rowArr.push(field);
      rows.push(rowArr);
      rowArr = [];
      field = "";
    } else field += ch;
  }
  rowArr.push(field);
  rows.push(rowArr);
  return rows.slice(0, MAX_ROWS).map((r) => r.slice(0, MAX_COLUMNS));
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------
export function blankSheet(): Sheet {
  const name = column("Name");
  const notes = column("Notes");
  const done = column("Done", "checkbox", { total: "count" });
  return { columns: [name, notes, done], rows: [row(), row(), row()] };
}

export function budgetSheet(): Sheet {
  const item = column("Item");
  const cat = column("Category", "select", { options: ["Housing", "Food", "Transport", "Fun", "Other"] });
  const amount = column("Amount", "number", { total: "sum" });
  const date = column("Date", "date");
  const paid = column("Paid", "checkbox", { total: "count" });
  return {
    columns: [item, cat, amount, date, paid],
    rows: [
      row({ [item.id]: "Rent", [cat.id]: "Housing", [amount.id]: 15000, [paid.id]: false }),
      row({ [item.id]: "Groceries", [cat.id]: "Food", [amount.id]: 4000, [paid.id]: false }),
      row({ [item.id]: "Metro card", [cat.id]: "Transport", [amount.id]: 800, [paid.id]: false }),
    ],
  };
}

export function contentPlanSheet(): Sheet {
  const idea = column("Idea");
  const status = column("Status", "select", { options: ["Idea", "Drafting", "Scheduled", "Posted"] });
  const date = column("Publish on", "date");
  const link = column("Inspiration", "url");
  const notes = column("Notes");
  return { columns: [idea, status, date, link, notes], rows: [row({ [status.id]: "Idea" }), row({ [status.id]: "Idea" }), row({ [status.id]: "Idea" })] };
}

export function readingTrackerSheet(): Sheet {
  const title = column("Title");
  const link = column("Link", "url");
  const type = column("Type", "select", { options: ["Article", "Post", "Paper", "Video", "Book"] });
  const minutes = column("Minutes", "number", { total: "sum" });
  const read = column("Read", "checkbox", { total: "count" });
  return { columns: [title, link, type, minutes, read], rows: [row(), row(), row()] };
}
