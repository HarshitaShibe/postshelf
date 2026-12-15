import { z } from "zod";

/** A page is an ordered list of blocks. Text is plain, with light inline formatting (see parseInline). */
export const BLOCK_TYPES = ["p", "h1", "h2", "h3", "bullet", "number", "todo", "quote", "callout", "code", "divider", "item"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export interface Block {
  id: string;
  type: BlockType;
  text: string;
  checked?: boolean;
  /** For "item": the saved item this block links to. */
  postId?: string;
}

export const MAX_BLOCKS = 2000;
export const MAX_BLOCK_TEXT = 10_000;
export const MAX_TITLE = 200;

export const blockSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,32}$/),
  type: z.enum(BLOCK_TYPES),
  text: z.string().max(MAX_BLOCK_TEXT),
  checked: z.boolean().optional(),
  postId: z.uuid().optional(),
});

export const pageContentSchema = z.array(blockSchema).max(MAX_BLOCKS);

export const pageInputSchema = z.object({
  title: z.string().trim().max(MAX_TITLE),
  icon: z.string().trim().max(16).nullable(),
  content: pageContentSchema,
});
export type PageInput = z.infer<typeof pageInputSchema>;

/** Read stored content defensively: unknown or broken blocks are dropped, never thrown. */
export function parseContent(raw: unknown): Block[] {
  if (!Array.isArray(raw)) return [];
  const out: Block[] = [];
  for (const b of raw.slice(0, MAX_BLOCKS)) {
    const r = blockSchema.safeParse(b);
    if (r.success) out.push(r.data);
  }
  return out;
}

let counter = 0;
export function newBlockId(): string {
  counter = (counter + 1) % 1_000_000;
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + counter.toString(36);
}

export function block(type: BlockType, text = "", extra: Partial<Block> = {}): Block {
  return { id: newBlockId(), type, text, ...extra };
}

export const BLOCK_LABELS: Record<BlockType, { label: string; hint: string; keywords: string }> = {
  p: { label: "Text", hint: "Plain paragraph", keywords: "paragraph text plain" },
  h1: { label: "Heading", hint: "Big section heading  ·  #", keywords: "heading h1 title" },
  h2: { label: "Subheading", hint: "Medium heading  ·  ##", keywords: "subheading h2 heading" },
  h3: { label: "Small heading", hint: "Small heading  ·  ###", keywords: "h3 heading small" },
  bullet: { label: "Bulleted list", hint: "Simple list  ·  -", keywords: "bullet list unordered" },
  number: { label: "Numbered list", hint: "List with numbers  ·  1.", keywords: "number ordered list" },
  todo: { label: "To-do", hint: "Checkbox  ·  []", keywords: "todo task checkbox check" },
  quote: { label: "Quote", hint: "Pull quote  ·  >", keywords: "quote blockquote" },
  callout: { label: "Callout", hint: "Highlighted note  ·  !", keywords: "callout note info highlight" },
  code: { label: "Code", hint: "Monospace block  ·  ```", keywords: "code snippet monospace" },
  divider: { label: "Divider", hint: "Line between sections  ·  ---", keywords: "divider line rule separator" },
  item: { label: "Saved item", hint: "Link something from your library  ·  @", keywords: "item link post saved library mention" },
};

/** Markdown-style shortcuts typed at the start of a block: "## " turns it into a subheading, etc. */
export function shortcutFor(text: string): { type: BlockType; rest: string; checked?: boolean } | null {
  const rules: [RegExp, BlockType, boolean?][] = [
    [/^### $/, "h3"],
    [/^## $/, "h2"],
    [/^# $/, "h1"],
    [/^[-*] $/, "bullet"],
    [/^1[.)] $/, "number"],
    [/^\[\] $/, "todo"],
    [/^\[ \] $/, "todo"],
    [/^\[x\] $/i, "todo", true],
    [/^> $/, "quote"],
    [/^! $/, "callout"],
    [/^```$/, "code"],
  ];
  for (const [re, type, checked] of rules) {
    if (re.test(text)) return { type, rest: "", ...(checked ? { checked: true } : {}) };
  }
  if (text === "---") return { type: "divider", rest: "" };
  return null;
}

// ---------------------------------------------------------------------------
// Inline formatting: **bold**, *italic*, `code`, ~~strike~~, [label](https://…)
// and bare https:// links. Returned as tokens, so the renderer never uses HTML.
// ---------------------------------------------------------------------------
export type Inline =
  | { kind: "text"; text: string }
  | { kind: "bold" | "italic" | "code" | "strike"; text: string }
  | { kind: "link"; text: string; href: string };

const INLINE_RE =
  /(\*\*([^*\n]+)\*\*)|(\*([^*\n]+)\*)|(`([^`\n]+)`)|(~~([^~\n]+)~~)|(\[([^\]\n]{1,300})\]\((https?:\/\/[^\s)]{1,2000})\))|(https?:\/\/[^\s<>()]{1,2000})/g;

export function safeHref(raw: string): string | null {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE_RE)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ kind: "text", text: text.slice(last, at) });
    if (m[2] !== undefined) out.push({ kind: "bold", text: m[2] });
    else if (m[4] !== undefined) out.push({ kind: "italic", text: m[4] });
    else if (m[6] !== undefined) out.push({ kind: "code", text: m[6] });
    else if (m[8] !== undefined) out.push({ kind: "strike", text: m[8] });
    else if (m[10] !== undefined) {
      const href = safeHref(m[11]);
      out.push(href ? { kind: "link", text: m[10], href } : { kind: "text", text: m[0] });
    } else if (m[12] !== undefined) {
      // Trailing punctuation belongs to the sentence, not the link.
      const raw = m[12].replace(/[.,;:!?]+$/, "");
      const href = safeHref(raw);
      out.push(href ? { kind: "link", text: raw, href } : { kind: "text", text: raw });
      if (raw.length < m[12].length) out.push({ kind: "text", text: m[12].slice(raw.length) });
    }
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ kind: "text", text: text.slice(last) });
  return out;
}

/** Headings, for the outline beside the page. */
export function outline(blocks: Block[]): { id: string; level: 1 | 2 | 3; text: string }[] {
  return blocks
    .filter((b) => (b.type === "h1" || b.type === "h2" || b.type === "h3") && b.text.trim())
    .map((b) => ({ id: b.id, level: Number(b.type[1]) as 1 | 2 | 3, text: b.text.trim() }));
}

/** Number of each numbered-list item, restarting after any other block. */
export function listNumbers(blocks: Block[]): Map<string, number> {
  const out = new Map<string, number>();
  let n = 0;
  for (const b of blocks) {
    n = b.type === "number" ? n + 1 : 0;
    if (b.type === "number") out.set(b.id, n);
  }
  return out;
}

export function stats(blocks: Block[]): { words: number; todos: number; done: number } {
  let words = 0;
  let todos = 0;
  let done = 0;
  for (const b of blocks) {
    if (b.type !== "code") words += b.text.split(/\s+/).filter(Boolean).length;
    if (b.type === "todo") {
      todos++;
      if (b.checked) done++;
    }
  }
  return { words, todos, done };
}

/** Plain Markdown, for copying or downloading a page. */
export function toMarkdown(title: string, blocks: Block[], items: Record<string, { title: string | null; url: string }> = {}): string {
  const nums = listNumbers(blocks);
  const lines: string[] = [];
  if (title.trim()) lines.push(`# ${title.trim()}`, "");
  let prev: BlockType | null = null;
  for (const b of blocks) {
    const LIST: BlockType[] = ["bullet", "number", "todo", "item"];
    if (prev && !(LIST.includes(b.type) && LIST.includes(prev))) lines.push("");
    switch (b.type) {
      case "h1": lines.push(`## ${b.text}`); break;
      case "h2": lines.push(`### ${b.text}`); break;
      case "h3": lines.push(`#### ${b.text}`); break;
      case "bullet": lines.push(`- ${b.text}`); break;
      case "number": lines.push(`${nums.get(b.id)}. ${b.text}`); break;
      case "todo": lines.push(`- [${b.checked ? "x" : " "}] ${b.text}`); break;
      case "quote": lines.push(...b.text.split("\n").map((l) => `> ${l}`)); break;
      case "callout": lines.push(...b.text.split("\n").map((l, i) => `> ${i === 0 ? "**Note:** " : ""}${l}`)); break;
      case "code": lines.push("```", b.text, "```"); break;
      case "divider": lines.push("---"); break;
      case "item": {
        const it = b.postId ? items[b.postId] : undefined;
        lines.push(it ? `- [${it.title || it.url}](${it.url})${b.text ? ` — ${b.text}` : ""}` : `- (saved item)${b.text ? ` — ${b.text}` : ""}`);
        break;
      }
      default: lines.push(b.text);
    }
    prev = b.type;
  }
  return lines.join("\n").trimEnd() + "\n";
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------
export interface PageTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  title: string;
  blocks: () => Block[];
}

const b = block;
export const PAGE_TEMPLATES: PageTemplate[] = [
  {
    id: "blank",
    name: "Blank page",
    description: "Start from nothing. Type / for blocks.",
    icon: "📄",
    title: "",
    blocks: () => [b("p")],
  },
  {
    id: "doc",
    name: "Document",
    description: "Heading, subheadings and sections, ready to fill in.",
    icon: "📝",
    title: "Untitled document",
    blocks: () => [
      b("callout", "One-line summary of what this document is for."),
      b("h1", "Overview"),
      b("p", ""),
      b("h2", "Background"),
      b("p", ""),
      b("h2", "Details"),
      b("p", ""),
      b("h3", "Open questions"),
      b("bullet", ""),
      b("h1", "Next steps"),
      b("todo", ""),
    ],
  },
  {
    id: "todo",
    name: "To-do list",
    description: "Today, this week and later, with checkboxes and a progress count.",
    icon: "✅",
    title: "To-do list",
    blocks: () => [
      b("h2", "Today"),
      b("todo", ""),
      b("h2", "This week"),
      b("todo", ""),
      b("h2", "Later"),
      b("todo", ""),
      b("divider"),
      b("callout", "Tick items off as you go. The count of done to-dos sits under the title."),
    ],
  },
  {
    id: "research",
    name: "Research notes",
    description: "Question, sources from your library, findings, takeaways.",
    icon: "🔬",
    title: "Research notes",
    blocks: () => [
      b("h1", "Question"),
      b("p", "What am I trying to find out?"),
      b("h1", "Sources"),
      b("p", "Type @ to link items from your library."),
      b("item", ""),
      b("h1", "Findings"),
      b("h2", "What the sources agree on"),
      b("bullet", ""),
      b("h2", "Where they disagree"),
      b("bullet", ""),
      b("h1", "Takeaways"),
      b("number", ""),
    ],
  },
  {
    id: "reading",
    name: "Reading list",
    description: "Saved items to read, with a note on why each matters.",
    icon: "📚",
    title: "Reading list",
    blocks: () => [
      b("p", "Things worth reading, and why. Tick them off as you go."),
      b("h2", "Up next"),
      b("item", ""),
      b("h2", "Read"),
      b("todo", ""),
      b("h2", "Notes"),
      b("p", ""),
    ],
  },
  {
    id: "meeting",
    name: "Meeting notes",
    description: "Agenda, notes, decisions and action items.",
    icon: "🗓️",
    title: "Meeting notes",
    blocks: () => [
      b("p", "Date:  ·  Attendees: "),
      b("h2", "Agenda"),
      b("number", ""),
      b("h2", "Notes"),
      b("bullet", ""),
      b("h2", "Decisions"),
      b("bullet", ""),
      b("h2", "Action items"),
      b("todo", ""),
    ],
  },
  {
    id: "brief",
    name: "Project brief",
    description: "Goal, audience, scope, milestones and risks.",
    icon: "🎯",
    title: "Project brief",
    blocks: () => [
      b("h1", "Goal"),
      b("p", ""),
      b("h1", "Who it's for"),
      b("p", ""),
      b("h1", "Scope"),
      b("h2", "In scope"),
      b("bullet", ""),
      b("h2", "Out of scope"),
      b("bullet", ""),
      b("h1", "Milestones"),
      b("todo", ""),
      b("h1", "Risks"),
      b("callout", ""),
    ],
  },
  {
    id: "weekly",
    name: "Weekly review",
    description: "What went well, what didn't, what's next.",
    icon: "🔁",
    title: "Weekly review",
    blocks: () => [
      b("h2", "Wins"),
      b("bullet", ""),
      b("h2", "What didn't go well"),
      b("bullet", ""),
      b("h2", "Best things I saved this week"),
      b("item", ""),
      b("h2", "Next week"),
      b("todo", ""),
    ],
  },
];

export function templateById(id: string | undefined): PageTemplate {
  return PAGE_TEMPLATES.find((t) => t.id === id) ?? PAGE_TEMPLATES[0];
}

export function pageShareUrl(origin: string, token: string): string {
  return `${origin}/s/p/${token}`;
}

/** Pasted text (plain or Markdown) as blocks: one per line, with headings, lists, to-dos, quotes and code fences. */
export function blocksFromText(text: string): Block[] {
  const out: Block[] = [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  for (let i = 0; i < lines.length && out.length < MAX_BLOCKS; i++) {
    const line = lines[i];
    if (/^```/.test(line)) {
      const code: string[] = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) code.push(lines[i]);
      out.push(block("code", code.join("\n").slice(0, MAX_BLOCK_TEXT)));
      continue;
    }
    let m: RegExpMatchArray | null;
    const t = (s: string) => s.slice(0, MAX_BLOCK_TEXT);
    if (!line.trim()) continue;
    else if ((m = line.match(/^#{4,6}\s+(.*)$/))) out.push(block("h3", t(m[1])));
    else if ((m = line.match(/^###\s+(.*)$/))) out.push(block("h3", t(m[1])));
    else if ((m = line.match(/^##\s+(.*)$/))) out.push(block("h2", t(m[1])));
    else if ((m = line.match(/^#\s+(.*)$/))) out.push(block("h1", t(m[1])));
    else if ((m = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/))) out.push(block("todo", t(m[2]), m[1].trim() ? { checked: true } : {}));
    else if ((m = line.match(/^\s*[-*+•]\s+(.*)$/))) out.push(block("bullet", t(m[1])));
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) out.push(block("number", t(m[1])));
    else if ((m = line.match(/^>\s?(.*)$/))) out.push(block("quote", t(m[1])));
    else if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) out.push(block("divider"));
    else out.push(block("p", t(line)));
  }
  return out;
}
