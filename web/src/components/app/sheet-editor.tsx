"use client";

import { useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Copy, Download, ExternalLink, MoreVertical, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageShell, PopMenu, PopMenuItem, downloadFile, fileName, usePageAutosave } from "@/components/app/page-shell";
import { safeHref } from "@/lib/pages";
import {
  COLUMN_LABELS,
  COLUMN_TYPES,
  MAX_COLUMNS,
  MAX_ROWS,
  TOTALS,
  TOTAL_LABELS,
  coerce,
  column,
  display,
  parseGrid,
  row,
  toCsv,
  toMarkdownTable,
  total,
  viewRows,
  type Cell,
  type Column,
  type ColumnType,
  type Row,
  type Sheet,
  type SheetView,
} from "@/lib/sheets";
import { cn, pluralize } from "@/lib/utils";

export interface SheetEditorProps {
  id: string;
  initialTitle: string;
  initialIcon: string | null;
  initialSheet: Sheet;
  updatedAt: string;
  canEdit: boolean;
  canShare: boolean;
  shared: boolean;
  spaceName: string | null;
}

export function SheetEditor(props: SheetEditorProps) {
  const { id, canEdit } = props;
  const [title, setTitle] = useState(props.initialTitle);
  const [icon, setIcon] = useState(props.initialIcon);
  const [sheet, setSheet] = useState<Sheet>(props.initialSheet);
  const [view, setView] = useState<SheetView>({});
  const auto = usePageAutosave(id, "sheet", { title, icon, content: sheet }, props.updatedAt);
  const tableRef = useRef<HTMLTableElement>(null);

  const change = (fn: (s: Sheet) => Sheet) => {
    setSheet((s) => fn(s));
    auto.touch();
  };
  const setCell = (rowId: string, colId: string, v: Cell) =>
    change((s) => ({ ...s, rows: s.rows.map((r) => (r.id === rowId ? { ...r, cells: { ...r.cells, [colId]: v } } : r)) }));
  const setColumn = (colId: string, p: Partial<Column>) =>
    change((s) => ({ ...s, columns: s.columns.map((c) => (c.id === colId ? { ...c, ...p } : c)) }));

  function changeType(col: Column, type: ColumnType) {
    change((s) => ({
      columns: s.columns.map((c) =>
        c.id === col.id
          ? {
              ...c,
              type,
              total: type === "number" ? c.total ?? "sum" : type === "checkbox" ? "count" : c.total === "count" ? "count" : "none",
              options: type === "select" ? c.options ?? [...new Set(s.rows.map((r) => r.cells[col.id]).filter((v): v is string => typeof v === "string" && v.trim() !== "").map((v) => v.slice(0, 60)))].slice(0, 50) : c.options,
            }
          : c,
      ),
      rows: s.rows.map((r) => ({ ...r, cells: { ...r.cells, [col.id]: coerce(type, r.cells[col.id]) } })),
    }));
  }

  function addRow(after?: string): string | null {
    if (sheet.rows.length >= MAX_ROWS) {
      toast.error(`A spreadsheet can have up to ${MAX_ROWS} rows.`);
      return null;
    }
    const r = row(Object.fromEntries(sheet.columns.filter((c) => c.type === "checkbox").map((c) => [c.id, false])));
    change((s) => {
      const i = after ? s.rows.findIndex((x) => x.id === after) : -1;
      return { ...s, rows: i < 0 ? [...s.rows, r] : [...s.rows.slice(0, i + 1), r, ...s.rows.slice(i + 1)] };
    });
    return r.id;
  }
  function addColumn() {
    if (sheet.columns.length >= MAX_COLUMNS) return void toast.error(`A spreadsheet can have up to ${MAX_COLUMNS} columns.`);
    const c = column(`Column ${sheet.columns.length + 1}`);
    change((s) => ({ ...s, columns: [...s.columns, c] }));
    setTimeout(() => tableRef.current?.querySelector<HTMLInputElement>(`[data-col-name="${c.id}"]`)?.select());
  }
  function deleteRow(r: Row) {
    const before = sheet;
    change((s) => ({ ...s, rows: s.rows.filter((x) => x.id !== r.id) }));
    toast("Row deleted", { action: { label: "Undo", onClick: () => change(() => before) } });
  }
  function deleteColumn(c: Column) {
    const before = sheet;
    change((s) => ({ columns: s.columns.filter((x) => x.id !== c.id), rows: s.rows.map((r) => ({ ...r, cells: Object.fromEntries(Object.entries(r.cells).filter(([k]) => k !== c.id)) })) }));
    if (view.sort?.columnId === c.id) setView((v) => ({ ...v, sort: undefined }));
    toast(`Column “${c.name || "Untitled"}” deleted`, { action: { label: "Undo", onClick: () => change(() => before) } });
  }
  function moveColumn(c: Column, dir: -1 | 1) {
    change((s) => {
      const i = s.columns.findIndex((x) => x.id === c.id);
      const j = i + dir;
      if (j < 0 || j >= s.columns.length) return s;
      const cols = [...s.columns];
      [cols[i], cols[j]] = [cols[j], cols[i]];
      return { ...s, columns: cols };
    });
  }

  const rows = useMemo(() => viewRows(sheet, view), [sheet, view]);

  function focusCell(r: number, c: number) {
    const el = tableRef.current?.querySelector<HTMLElement>(`[data-r="${r}"][data-c="${c}"]`);
    el?.focus();
    if (el instanceof HTMLInputElement && el.type === "text") el.select();
  }

  function onCellKey(e: KeyboardEvent<HTMLElement>, r: number, c: number) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      (e.currentTarget as HTMLElement).blur();
      if (r === rows.length - 1 && !view.query && !view.sort) {
        if (addRow()) setTimeout(() => focusCell(r + 1, c));
      } else setTimeout(() => focusCell(r + 1, c));
    } else if (e.key === "ArrowDown" && r < rows.length - 1) {
      e.preventDefault();
      focusCell(r + 1, c);
    } else if (e.key === "ArrowUp" && r > 0) {
      e.preventDefault();
      focusCell(r - 1, c);
    }
  }

  /** Paste a block copied from Excel / Google Sheets (or CSV) starting at this cell. */
  function onPaste(e: ClipboardEvent<HTMLElement>, r: number, c: number) {
    const text = e.clipboardData.getData("text/plain");
    if (!text.includes("\t") && !text.includes("\n")) return;
    e.preventDefault();
    const grid = parseGrid(text);
    if (!grid.length) return;
    const width = Math.max(...grid.map((g) => g.length));
    change((s) => {
      const cols = [...s.columns];
      while (cols.length < Math.min(MAX_COLUMNS, c + width)) cols.push(column(`Column ${cols.length + 1}`));
      const shown = viewRows(s, view);
      const all = [...s.rows];
      const targets: Row[] = [];
      for (let i = 0; i < grid.length; i++) {
        let target = shown[r + i];
        if (!target) {
          if (all.length >= MAX_ROWS) break;
          target = row();
          all.push(target);
        }
        targets.push(target);
      }
      const updates = new Map<string, Record<string, Cell>>();
      targets.forEach((t, i) => {
        const cells = { ...t.cells };
        grid[i].forEach((v, j) => {
          const col = cols[c + j];
          if (col) cells[col.id] = coerce(col.type, v);
        });
        updates.set(t.id, cells);
      });
      return { columns: cols, rows: all.map((x) => (updates.has(x.id) ? { ...x, cells: updates.get(x.id)! } : x)) };
    });
    toast.success(`Pasted ${pluralize(grid.length, "row")}`);
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(toMarkdownTable(title, sheet));
      toast.success("Copied as a Markdown table");
    } catch {
      toast.error("Couldn't copy. Use Download instead.");
    }
  }

  const sortIcon = (c: Column) =>
    view.sort?.columnId !== c.id ? null : view.sort.dir === "asc" ? <ArrowUp className="h-3 w-3" aria-label="sorted ascending" /> : <ArrowDown className="h-3 w-3" aria-label="sorted descending" />;

  return (
    <PageShell
      id={id}
      title={title}
      icon={icon}
      onTitle={(t) => (setTitle(t), auto.touch())}
      onIcon={(i) => (setIcon(i), auto.touch())}
      canEdit={canEdit}
      canShare={props.canShare}
      shared={props.shared}
      saveState={auto.save}
      onRetry={() => void auto.flush()}
      flush={auto.flush}
      forget={auto.forget}
      subtitle={`${props.spaceName ? `In ${props.spaceName} · ` : ""}${pluralize(sheet.rows.length, "row")} · ${pluralize(sheet.columns.length, "column")}`}
      menu={(close) => (
        <>
          <PopMenuItem icon={<Download className="h-4 w-4" />} onClick={() => (close(), downloadFile(fileName(title, "csv"), toCsv(sheet), "text/csv;charset=utf-8"))}>
            Download .csv
          </PopMenuItem>
          <PopMenuItem icon={<Copy className="h-4 w-4" />} onClick={() => (close(), void copyMarkdown())}>
            Copy as Markdown
          </PopMenuItem>
        </>
      )}
      toolbar={
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-faint" aria-hidden />
            <input
              value={view.query ?? ""}
              onChange={(e) => setView((v) => ({ ...v, query: e.target.value }))}
              placeholder="Search rows"
              aria-label="Search rows"
              className="h-8 w-52 rounded-lg border border-border bg-surface pl-8 pr-3 text-ui outline-none focus:border-border-strong"
            />
          </label>
          {view.sort && (
            <button type="button" onClick={() => setView((v) => ({ ...v, sort: undefined }))} className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-ui text-muted hover:text-fg">
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden /> Sorted by {sheet.columns.find((c) => c.id === view.sort?.columnId)?.name || "column"}
              <X className="h-3.5 w-3.5" aria-label="Clear sort" />
            </button>
          )}
          {canEdit && (
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" onClick={() => addColumn()}>
                <Plus className="h-4 w-4" aria-hidden /> Column
              </Button>
              <Button variant="outline" size="sm" onClick={() => addRow()}>
                <Plus className="h-4 w-4" aria-hidden /> Row
              </Button>
            </div>
          )}
        </div>
      }
    >
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table ref={tableRef} className="w-full border-collapse text-ui">
          <thead>
            <tr className="border-b border-border bg-surface-2/60">
              <th className="w-10 px-2 py-2 text-right text-xs font-normal text-faint">#</th>
              {sheet.columns.map((c, ci) => (
                <th key={c.id} scope="col" className="min-w-40 border-l border-border p-0 text-left font-medium">
                  <ColumnHeader
                    col={c}
                    canEdit={canEdit}
                    first={ci === 0}
                    last={ci === sheet.columns.length - 1}
                    sortIcon={sortIcon(c)}
                    onRename={(name) => setColumn(c.id, { name })}
                    onType={(t) => changeType(c, t)}
                    onOptions={(options) => setColumn(c.id, { options })}
                    onSort={(dir) => setView((v) => ({ ...v, sort: { columnId: c.id, dir } }))}
                    onMove={(d) => moveColumn(c, d)}
                    onDelete={() => deleteColumn(c)}
                  />
                </th>
              ))}
              {canEdit && <th className="w-10 border-l border-border" aria-label="Row actions" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={r.id} className="group border-b border-border last:border-b-0 hover:bg-surface-2/40">
                <td className="px-2 text-right text-xs tabular-nums text-faint">{ri + 1}</td>
                {sheet.columns.map((c, ci) => (
                  <td key={c.id} className="border-l border-border p-0">
                    {canEdit ? (
                      <CellEditor
                        col={c}
                        value={r.cells[c.id]}
                        r={ri}
                        c={ci}
                        label={`${c.name || "Column"}, row ${ri + 1}`}
                        onCommit={(v) => setCell(r.id, c.id, v)}
                        onKeyDown={(e) => onCellKey(e, ri, ci)}
                        onPaste={(e) => onPaste(e, ri, ci)}
                      />
                    ) : (
                      <CellView col={c} value={r.cells[c.id]} />
                    )}
                  </td>
                ))}
                {canEdit && (
                  <td className="border-l border-border px-1 text-center">
                    <button type="button" onClick={() => deleteRow(r)} className="rounded p-1 text-faint opacity-0 hover:bg-surface-2 hover:text-danger focus:opacity-100 group-hover:opacity-100" aria-label={`Delete row ${ri + 1}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={sheet.columns.length + 2} className="px-4 py-8 text-center text-muted">
                  {view.query ? "No row matches." : canEdit ? "No rows yet. Add one, or paste from a spreadsheet." : "No rows yet."}
                </td>
              </tr>
            )}
          </tbody>
          {sheet.columns.some((c) => (c.total ?? "none") !== "none") || canEdit ? (
            <tfoot>
              <tr className="border-t border-border bg-surface-2/40 text-xs">
                <td />
                {sheet.columns.map((c) => (
                  <td key={c.id} className="border-l border-border px-3 py-1.5">
                    <TotalCell col={c} rows={rows} canEdit={canEdit} onChange={(t) => setColumn(c.id, { total: t })} />
                  </td>
                ))}
                {canEdit && <td className="border-l border-border" />}
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
      {canEdit && (
        <p className="mt-3 text-xs text-faint">
          Paste cells from Excel or Google Sheets into any cell. Enter moves down and adds a row at the end; ↑ ↓ move between rows; Tab moves right.
        </p>
      )}
    </PageShell>
  );
}

function ColumnHeader(p: {
  col: Column;
  canEdit: boolean;
  first: boolean;
  last: boolean;
  sortIcon: React.ReactNode;
  onRename: (n: string) => void;
  onType: (t: ColumnType) => void;
  onOptions: (o: string[]) => void;
  onSort: (d: "asc" | "desc") => void;
  onMove: (d: -1 | 1) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { col } = p;
  return (
    <div className="relative flex items-center gap-1 px-1">
      {p.canEdit ? (
        <input
          data-col-name={col.id}
          value={col.name}
          onChange={(e) => p.onRename(e.target.value.slice(0, 100))}
          aria-label="Column name"
          placeholder="Column"
          className="h-9 min-w-0 flex-1 bg-transparent px-2 font-medium outline-none placeholder:text-faint focus:bg-surface"
        />
      ) : (
        <span className="flex-1 px-2 py-2">{col.name || "Column"}</span>
      )}
      {p.sortIcon}
      <span className="text-[10px] uppercase tracking-wide text-faint">{COLUMN_LABELS[col.type]}</span>
      <button type="button" onClick={() => setOpen((o) => !o)} className="rounded p-1 text-faint hover:bg-surface-2 hover:text-fg" aria-label={`Options for column ${col.name || "Column"}`} aria-expanded={open}>
        <MoreVertical className="h-3.5 w-3.5" />
      </button>
      {open && (
        <PopMenu onClose={() => setOpen(false)} className="right-0 top-9 w-60 font-normal">
          <PopMenuItem icon={<ArrowUp className="h-4 w-4" />} onClick={() => (setOpen(false), p.onSort("asc"))}>Sort A → Z / low → high</PopMenuItem>
          <PopMenuItem icon={<ArrowDown className="h-4 w-4" />} onClick={() => (setOpen(false), p.onSort("desc"))}>Sort Z → A / high → low</PopMenuItem>
          {p.canEdit && (
            <>
              <div className="my-1 border-t border-border" />
              <label className="block px-2.5 py-1.5 text-xs text-muted">
                Type
                <select value={col.type} onChange={(e) => p.onType(e.target.value as ColumnType)} className="mt-1 block h-8 w-full rounded-md border border-border bg-surface px-2 text-ui text-fg">
                  {COLUMN_TYPES.map((t) => (
                    <option key={t} value={t}>{COLUMN_LABELS[t]}</option>
                  ))}
                </select>
              </label>
              {col.type === "select" && (
                <label className="block px-2.5 py-1.5 text-xs text-muted">
                  Choices (comma-separated)
                  <input
                    defaultValue={(col.options ?? []).join(", ")}
                    onBlur={(e) => p.onOptions([...new Set(e.target.value.split(",").map((o) => o.trim().slice(0, 60)).filter(Boolean))].slice(0, 50))}
                    className="mt-1 block h-8 w-full rounded-md border border-border bg-surface px-2 text-ui text-fg"
                  />
                </label>
              )}
              <div className="my-1 border-t border-border" />
              {!p.first && <PopMenuItem icon={<ChevronLeft className="h-4 w-4" />} onClick={() => (setOpen(false), p.onMove(-1))}>Move left</PopMenuItem>}
              {!p.last && <PopMenuItem icon={<ChevronRight className="h-4 w-4" />} onClick={() => (setOpen(false), p.onMove(1))}>Move right</PopMenuItem>}
              <PopMenuItem icon={<Trash2 className="h-4 w-4" />} danger onClick={() => (setOpen(false), p.onDelete())}>Delete column</PopMenuItem>
            </>
          )}
        </PopMenu>
      )}
    </div>
  );
}

const cellInput = "h-9 w-full bg-transparent px-3 outline-none focus:bg-[var(--accent-soft)] focus:ring-1 focus:ring-inset focus:ring-[var(--accent)]";

function CellEditor({
  col,
  value,
  r,
  c,
  label,
  onCommit,
  onKeyDown,
  onPaste,
}: {
  col: Column;
  value: Cell | undefined;
  r: number;
  c: number;
  label: string;
  onCommit: (v: Cell) => void;
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
  onPaste: (e: ClipboardEvent<HTMLElement>) => void;
}) {
  const common = { "data-r": r, "data-c": c, "aria-label": label, onKeyDown, onPaste };
  if (col.type === "checkbox") {
    return (
      <div className="flex h-9 items-center px-3">
        <input type="checkbox" {...common} checked={value === true} onChange={(e) => onCommit(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
      </div>
    );
  }
  if (col.type === "select") {
    const opts = col.options ?? [];
    const v = typeof value === "string" ? value : "";
    return (
      <select {...common} value={v} onChange={(e) => onCommit(e.target.value || null)} className={cn(cellInput, "cursor-pointer appearance-none", !v && "text-faint")}>
        <option value="">—</option>
        {v && !opts.includes(v) && <option value={v}>{v}</option>}
        {opts.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    );
  }
  if (col.type === "date") {
    return <input type="date" {...common} value={typeof value === "string" ? value : ""} onChange={(e) => onCommit(e.target.value || null)} className={cellInput} />;
  }
  return <TextCell col={col} value={value} common={common} onCommit={onCommit} />;
}

/** Text, number and link cells keep a draft while typing and save on blur or Enter. */
function TextCell({ col, value, common, onCommit }: { col: Column; value: Cell | undefined; common: Record<string, unknown>; onCommit: (v: Cell) => void }) {
  const shown = value === null || value === undefined ? "" : String(value);
  const [draft, setDraft] = useState<string | null>(null);
  const href = col.type === "url" && typeof value === "string" ? safeHref(value) : null;
  const commit = () => {
    if (draft === null) return;
    const v = coerce(col.type, draft);
    if (col.type === "number" && draft.trim() && v === null) toast.error("That isn't a number.");
    if (v !== value) onCommit(v);
    setDraft(null);
  };
  return (
    <div className="relative flex items-center">
      <input
        type="text"
        inputMode={col.type === "number" ? "decimal" : undefined}
        {...common}
        value={draft ?? shown}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        className={cn(cellInput, col.type === "number" && "text-right tabular-nums", href && "pr-8 text-[var(--accent)]")}
      />
      {href && draft === null && (
        <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="absolute right-2 rounded p-0.5 text-faint hover:text-fg" aria-label="Open link">
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

export function CellView({ col, value }: { col: Column; value: Cell | undefined }) {
  if (col.type === "checkbox") return <span className="flex h-9 items-center px-3">{value === true ? "✓" : ""}<span className="sr-only">{value ? "Yes" : "No"}</span></span>;
  if (col.type === "url" && typeof value === "string") {
    const href = safeHref(value);
    return href ? (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="block truncate px-3 py-2 text-[var(--accent)] hover:underline">{value}</a>
    ) : (
      <span className="block px-3 py-2">{value}</span>
    );
  }
  return <span className={cn("block px-3 py-2", col.type === "number" && "text-right tabular-nums")}>{display(col, value)}</span>;
}

function TotalCell({ col, rows, canEdit, onChange }: { col: Column; rows: Row[]; canEdit: boolean; onChange: (t: (typeof TOTALS)[number]) => void }) {
  const t = col.total ?? "none";
  const value = total(col, rows);
  const allowed = col.type === "number" ? TOTALS : (["none", "count"] as const);
  if (!canEdit) return t === "none" ? null : <span className="text-muted">{TOTAL_LABELS[t]} <span className="font-medium text-fg tabular-nums">{value}</span></span>;
  return (
    <label className="flex items-center justify-between gap-2 text-muted">
      <select value={t} onChange={(e) => onChange(e.target.value as (typeof TOTALS)[number])} aria-label={`Total for ${col.name || "column"}`} className="bg-transparent text-xs outline-none hover:text-fg">
        {allowed.map((x) => (
          <option key={x} value={x}>{x === "none" ? "No total" : TOTAL_LABELS[x]}</option>
        ))}
      </select>
      {value !== null && <span className="font-medium tabular-nums text-fg">{value}</span>}
    </label>
  );
}

/** Read-only spreadsheet for shared links: search and sort, no editing. */
export function SheetReadOnly({ sheet }: { sheet: Sheet }) {
  const [view, setView] = useState<SheetView>({});
  const rows = useMemo(() => viewRows(sheet, view), [sheet, view]);
  const sortBy = (c: Column) =>
    setView((v) => ({ ...v, sort: { columnId: c.id, dir: v.sort?.columnId === c.id && v.sort.dir === "asc" ? "desc" : "asc" } }));
  return (
    <div>
      {sheet.rows.length > 8 && (
        <label className="relative mb-3 inline-block">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-faint" aria-hidden />
          <input value={view.query ?? ""} onChange={(e) => setView((v) => ({ ...v, query: e.target.value }))} placeholder="Search rows" aria-label="Search rows" className="h-8 w-52 rounded-lg border border-border bg-surface pl-8 pr-3 text-ui outline-none focus:border-border-strong" />
        </label>
      )}
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full border-collapse text-ui">
          <thead>
            <tr className="border-b border-border bg-surface-2/60">
              {sheet.columns.map((c) => (
                <th key={c.id} scope="col" className="min-w-32 border-l border-border p-0 text-left font-medium first:border-l-0">
                  <button type="button" onClick={() => sortBy(c)} className="flex w-full items-center gap-1 px-3 py-2 text-left hover:bg-surface-2">
                    {c.name || "Column"}
                    {view.sort?.columnId === c.id && (view.sort.dir === "asc" ? <ArrowUp className="h-3 w-3" aria-label="sorted ascending" /> : <ArrowDown className="h-3 w-3" aria-label="sorted descending" />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-border last:border-b-0">
                {sheet.columns.map((c) => (
                  <td key={c.id} className="border-l border-border p-0 first:border-l-0"><CellView col={c} value={r.cells[c.id]} /></td>
                ))}
              </tr>
            ))}
          </tbody>
          {sheet.columns.some((c) => (c.total ?? "none") !== "none") && (
            <tfoot>
              <tr className="border-t border-border bg-surface-2/40 text-xs">
                {sheet.columns.map((c) => (
                  <td key={c.id} className="border-l border-border px-3 py-1.5 first:border-l-0">
                    {(c.total ?? "none") !== "none" && <span className="text-muted">{TOTAL_LABELS[c.total!]} <span className="font-medium tabular-nums text-fg">{total(c, rows)}</span></span>}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
