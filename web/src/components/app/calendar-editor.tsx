"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight, Copy, Download, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";
import { PageShell, PopMenuItem, downloadFile, fileName, usePageAutosave } from "@/components/app/page-shell";
import {
  EVENT_COLORS,
  MAX_EVENTS,
  addDays,
  addMonths,
  event as newEvent,
  eventsOn,
  formatDay,
  formatTime,
  fromIso,
  iso,
  monthGrid,
  toIcs,
  toMarkdownAgenda,
  upcoming,
  weekOf,
  type CalEvent,
  type Calendar,
  type EventColor,
} from "@/lib/calendar";
import { cn, pluralize } from "@/lib/utils";

export const COLOR_CLASSES: Record<EventColor, string> = {
  accent: "bg-[var(--accent-soft)] text-[var(--accent)]",
  blue: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  amber: "bg-amber-500/20 text-amber-800 dark:text-amber-300",
  rose: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  slate: "bg-surface-3 text-muted",
};
const DOT: Record<EventColor, string> = {
  accent: "bg-[var(--accent)]",
  blue: "bg-sky-500",
  green: "bg-emerald-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  slate: "bg-faint",
};
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
type Mode = "month" | "week" | "agenda";

export interface CalendarEditorProps {
  id: string;
  initialTitle: string;
  initialIcon: string | null;
  initialCalendar: Calendar;
  updatedAt: string;
  canEdit: boolean;
  canShare: boolean;
  shared: boolean;
  spaceName: string | null;
}

export function CalendarEditor(props: CalendarEditorProps) {
  const { id, canEdit } = props;
  const [title, setTitle] = useState(props.initialTitle);
  const [icon, setIcon] = useState(props.initialIcon);
  const [cal, setCal] = useState<Calendar>(props.initialCalendar);
  const auto = usePageAutosave(id, "calendar", { title, icon, content: cal }, props.updatedAt);
  const [editing, setEditing] = useState<CalEvent | null>(null);
  const [isNew, setIsNew] = useState(false);

  const change = (fn: (c: Calendar) => Calendar) => {
    setCal(fn);
    auto.touch();
  };

  function openNew(date: string) {
    if (!canEdit) return;
    if (cal.events.length >= MAX_EVENTS) return void toast.error(`A calendar can have up to ${MAX_EVENTS} events.`);
    setIsNew(true);
    setEditing(newEvent("", date, { color: "accent" }));
  }
  function openEvent(e: CalEvent) {
    setIsNew(false);
    setEditing(e);
  }
  function saveEvent(e: CalEvent) {
    change((c) => ({ events: isNew ? [...c.events, e] : c.events.map((x) => (x.id === e.id ? e : x)) }));
    setEditing(null);
  }
  function deleteEvent(e: CalEvent) {
    const before = cal;
    change((c) => ({ events: c.events.filter((x) => x.id !== e.id) }));
    setEditing(null);
    toast("Event deleted", { action: { label: "Undo", onClick: () => change(() => before) } });
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(toMarkdownAgenda(title, cal));
      toast.success("Copied as a Markdown list");
    } catch {
      toast.error("Couldn't copy. Use Download instead.");
    }
  }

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
      subtitle={`${props.spaceName ? `In ${props.spaceName} · ` : ""}${pluralize(cal.events.length, "event")}`}
      menu={(close) => (
        <>
          <PopMenuItem icon={<Download className="h-4 w-4" />} onClick={() => (close(), downloadFile(fileName(title, "ics"), toIcs(title, cal), "text/calendar;charset=utf-8"))}>
            Download .ics
          </PopMenuItem>
          <PopMenuItem icon={<Copy className="h-4 w-4" />} onClick={() => (close(), void copyMarkdown())}>
            Copy as Markdown
          </PopMenuItem>
        </>
      )}
    >
      <CalendarView calendar={cal} onDay={canEdit ? openNew : undefined} onEvent={openEvent} canEdit={canEdit} />
      {editing && (
        <EventDialog
          key={editing.id}
          event={editing}
          isNew={isNew}
          readOnly={!canEdit}
          onClose={() => setEditing(null)}
          onSave={saveEvent}
          onDelete={() => deleteEvent(editing)}
        />
      )}
    </PageShell>
  );
}

/** Month, week and agenda views. Read-only when there is no onDay. */
const noop = () => () => {};
/** Today in the visitor's time zone. Null while rendering on the server (which runs in UTC). */
function useToday(): string | null {
  return useSyncExternalStore(noop, () => iso(new Date()), () => null);
}

export function CalendarView(props: { calendar: Calendar; onDay?: (day: string) => void; onEvent?: (e: CalEvent) => void; canEdit?: boolean }) {
  const today = useToday();
  if (!today) return <div className="h-96 animate-pulse rounded-xl border border-border bg-surface" aria-busy="true" />;
  return <CalendarBody {...props} today={today} />;
}

function CalendarBody({ calendar, onDay, onEvent, canEdit = false, today }: { calendar: Calendar; onDay?: (day: string) => void; onEvent?: (e: CalEvent) => void; canEdit?: boolean; today: string }) {
  const [mode, setMode] = useState<Mode>("month");
  const [cursor, setCursor] = useState(today);
  const weeks = useMemo(() => monthGrid(cursor), [cursor]);
  const week = useMemo(() => weekOf(cursor), [cursor]);
  const month = fromIso(cursor).getMonth();
  const label =
    mode === "week"
      ? `${formatDay(week[0], { day: "numeric", month: "short" })} – ${formatDay(week[6], { day: "numeric", month: "short", year: "numeric" })}`
      : fromIso(cursor).toLocaleDateString("en", { month: "long", year: "numeric" });
  const step = (dir: -1 | 1) => setCursor((c) => (mode === "week" ? addDays(c, 7 * dir) : addMonths(c, dir)));
  const agenda = useMemo(() => upcoming(calendar.events, today, 200), [calendar.events, today]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Calendar view" className="inline-flex rounded-lg border border-border bg-surface p-0.5">
          {(["month", "week", "agenda"] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn("rounded-md px-3 py-1 text-ui capitalize transition", mode === m ? "bg-surface-2 font-medium text-fg" : "text-muted hover:text-fg")}>
              {m}
            </button>
          ))}
        </div>
        {mode !== "agenda" && (
          <>
            <Button variant="outline" size="sm" onClick={() => setCursor(today)}>Today</Button>
            <Button variant="ghost" size="icon-sm" aria-label={mode === "week" ? "Previous week" : "Previous month"} onClick={() => step(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon-sm" aria-label={mode === "week" ? "Next week" : "Next month"} onClick={() => step(1)}><ChevronRight className="h-4 w-4" /></Button>
            <h2 className="text-lg font-semibold tracking-tight" aria-live="polite">{label}</h2>
          </>
        )}
        {canEdit && onDay && (
          <Button size="sm" className="ml-auto" onClick={() => onDay(mode === "month" && fromIso(cursor).getMonth() !== fromIso(today).getMonth() ? iso(new Date(fromIso(cursor).getFullYear(), month, 1)) : today)}>
            <Plus className="h-4 w-4" aria-hidden /> Event
          </Button>
        )}
      </div>

      {mode === "month" && (
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="grid grid-cols-7 border-b border-border bg-surface-2/60 text-xs text-faint">
            {WEEKDAYS.map((d) => (
              <div key={d} className="px-2 py-1.5">{d}</div>
            ))}
          </div>
          {weeks.map((w) => (
            <div key={w[0]} className="grid grid-cols-7 border-b border-border last:border-b-0">
              {w.map((day) => {
                const evs = eventsOn(calendar.events, day);
                const inMonth = fromIso(day).getMonth() === month;
                return (
                  <div key={day} className={cn("group relative min-h-24 border-l border-border p-1 first:border-l-0 sm:min-h-28", !inMonth && "bg-surface-2/40")}>
                    <div className="flex items-center justify-between">
                      <span className={cn("inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs tabular-nums", day === today ? "bg-[var(--accent)] font-semibold text-white" : inMonth ? "text-fg" : "text-faint")}>
                        {fromIso(day).getDate()}
                      </span>
                      {onDay && (
                        <button type="button" onClick={() => onDay(day)} className="rounded p-0.5 text-faint opacity-0 hover:bg-surface-2 hover:text-fg focus:opacity-100 group-hover:opacity-100" aria-label={`Add an event on ${formatDay(day, { weekday: "long", day: "numeric", month: "long" })}`}>
                          <CalendarPlus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <ul className="mt-0.5 space-y-0.5">
                      {evs.slice(0, 3).map((e) => (
                        <li key={e.id}>
                          <EventChip e={e} onClick={onEvent ? () => onEvent(e) : undefined} />
                        </li>
                      ))}
                    </ul>
                    {evs.length > 3 && (
                      <button type="button" onClick={() => (setCursor(day), setMode("week"))} className="mt-0.5 px-1 text-[11px] text-muted hover:text-fg">
                        +{evs.length - 3} more
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {mode === "week" && (
        <div className="grid gap-2 sm:grid-cols-7">
          {week.map((day) => {
            const evs = eventsOn(calendar.events, day);
            return (
              <div key={day} className={cn("min-h-40 rounded-xl border bg-surface p-2", day === today ? "border-[var(--accent)]" : "border-border")}>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs text-muted">{formatDay(day)}</span>
                  {onDay && (
                    <button type="button" onClick={() => onDay(day)} className="rounded p-0.5 text-faint hover:bg-surface-2 hover:text-fg" aria-label={`Add an event on ${formatDay(day, { weekday: "long", day: "numeric", month: "long" })}`}>
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <ul className="space-y-1">
                  {evs.map((e) => (
                    <li key={e.id}><EventChip e={e} onClick={onEvent ? () => onEvent(e) : undefined} roomy /></li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {mode === "agenda" && (
        <div className="rounded-xl border border-border bg-surface">
          {agenda.length === 0 ? (
            <p className="px-4 py-8 text-center text-ui text-muted">Nothing coming up.</p>
          ) : (
            <ul className="divide-y divide-border">
              {agenda.map((e, i) => (
                <li key={e.id} className="flex gap-4 px-4 py-2.5">
                  <span className={cn("w-28 shrink-0 text-ui", i > 0 && agenda[i - 1].date === e.date ? "invisible" : "text-muted")}>{formatDay(e.date)}</span>
                  <button type="button" onClick={onEvent ? () => onEvent(e) : undefined} disabled={!onEvent} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <span className={cn("h-2 w-2 shrink-0 rounded-full", DOT[e.color ?? "accent"])} aria-hidden />
                    <span className={cn("truncate font-medium", e.done && "text-muted line-through")}>{e.title || "Untitled"}</span>
                    <span className="shrink-0 text-xs text-faint">
                      {e.time ? formatTime(e.time) : "All day"}
                      {e.end && e.end !== e.date ? ` · until ${formatDay(e.end, { day: "numeric", month: "short" })}` : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function EventChip({ e, onClick, roomy }: { e: CalEvent; onClick?: () => void; roomy?: boolean }) {
  const cls = cn("block w-full truncate rounded-md px-1.5 text-left text-[11px] leading-5", roomy && "py-0.5 text-xs", COLOR_CLASSES[e.color ?? "accent"], e.done && "line-through opacity-60");
  const body = (
    <>
      {e.time && <span className="mr-1 tabular-nums opacity-80">{formatTime(e.time)}</span>}
      {e.title || "Untitled"}
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(cls, "hover:opacity-80")} title={e.title}>{body}</button>
  ) : (
    <span className={cls} title={e.title}>{body}</span>
  );
}

function EventDialog({
  event: initial,
  isNew,
  readOnly,
  onClose,
  onSave,
  onDelete,
}: {
  event: CalEvent;
  isNew: boolean;
  readOnly: boolean;
  onClose: () => void;
  onSave: (e: CalEvent) => void;
  onDelete: () => void;
}) {
  const [e, setE] = useState<CalEvent>(initial);
  const [error, setError] = useState<string | null>(null);

  function submit(ev: FormEvent) {
    ev.preventDefault();
    if (!e.title.trim()) return setError("Give the event a title.");
    if (e.end && e.end < e.date) return setError("The end date is before the start date.");
    const out: CalEvent = { id: e.id, title: e.title.trim().slice(0, 200), date: e.date };
    if (e.end && e.end !== e.date) out.end = e.end;
    if (e.time) out.time = e.time;
    if (e.color) out.color = e.color;
    if (e.note?.trim()) out.note = e.note.trim().slice(0, 2000);
    if (e.done) out.done = true;
    onSave(out);
  }

  if (readOnly) {
    return (
      <Dialog open onClose={onClose} title={e.title || "Untitled"}>
        <p className="text-ui text-muted">
          {formatDay(e.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          {e.end && e.end !== e.date && ` – ${formatDay(e.end, { weekday: "long", day: "numeric", month: "long" })}`}
          {e.time ? ` · ${formatTime(e.time)}` : " · All day"}
        </p>
        {e.note && <p className="mt-3 whitespace-pre-wrap text-sm">{e.note}</p>}
      </Dialog>
    );
  }

  return (
    <Dialog open onClose={onClose} title={isNew ? "New event" : "Edit event"}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="ev-title">Title</Label>
          <Input id="ev-title" data-autofocus value={e.title} maxLength={200} onChange={(x) => (setE({ ...e, title: x.target.value }), setError(null))} placeholder="What's happening?" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="ev-date">Date</Label>
            <Input id="ev-date" type="date" required value={e.date} onChange={(x) => x.target.value && setE({ ...e, date: x.target.value })} />
          </div>
          <div>
            <Label htmlFor="ev-end">Ends (optional)</Label>
            <Input id="ev-end" type="date" min={e.date} value={e.end ?? ""} onChange={(x) => setE({ ...e, end: x.target.value || undefined })} />
          </div>
          <div>
            <Label htmlFor="ev-time">Time (optional)</Label>
            <Input id="ev-time" type="time" value={e.time ?? ""} onChange={(x) => setE({ ...e, time: x.target.value || undefined })} />
          </div>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Colour</legend>
          <div className="flex gap-2">
            {EVENT_COLORS.map((c) => (
              <label key={c} className="cursor-pointer">
                <input type="radio" name="ev-color" value={c} checked={(e.color ?? "accent") === c} onChange={() => setE({ ...e, color: c })} className="peer sr-only" aria-label={c} />
                <span className={cn("block h-6 w-6 rounded-full ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-checked:ring-fg peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent)]", DOT[c])} />
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <Label htmlFor="ev-note">Note (optional)</Label>
          <Textarea id="ev-note" rows={3} maxLength={2000} value={e.note ?? ""} onChange={(x) => setE({ ...e, note: x.target.value })} />
        </div>
        {!isNew && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={Boolean(e.done)} onChange={(x) => setE({ ...e, done: x.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />
            Done
          </label>
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex items-center justify-between gap-2 pt-1">
          {!isNew ? <Button type="button" variant="ghost" className="text-danger" onClick={onDelete}>Delete</Button> : <span />}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit">{isNew ? "Add event" : "Save"}</Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
