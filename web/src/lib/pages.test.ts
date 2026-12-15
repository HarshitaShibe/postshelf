import { describe, expect, it } from "vitest";
import {
  block,
  listNumbers,
  outline,
  PAGE_TEMPLATES,
  pageContentSchema,
  parseContent,
  parseInline,
  shortcutFor,
  stats,
  toMarkdown,
} from "./pages";

describe("parseInline", () => {
  it("splits formatting into tokens", () => {
    expect(parseInline("a **b** *c* `d` ~~e~~")).toEqual([
      { kind: "text", text: "a " },
      { kind: "bold", text: "b" },
      { kind: "text", text: " " },
      { kind: "italic", text: "c" },
      { kind: "text", text: " " },
      { kind: "code", text: "d" },
      { kind: "text", text: " " },
      { kind: "strike", text: "e" },
    ]);
  });

  it("only links http(s), and leaves trailing punctuation out", () => {
    expect(parseInline("[x](https://a.com/p)")).toEqual([{ kind: "link", text: "x", href: "https://a.com/p" }]);
    expect(parseInline("see https://a.com/x.")).toEqual([
      { kind: "text", text: "see " },
      { kind: "link", text: "https://a.com/x", href: "https://a.com/x" },
      { kind: "text", text: "." },
    ]);
    expect(parseInline("[x](javascript:alert(1))").every((t) => t.kind !== "link")).toBe(true);
  });
});

describe("shortcuts", () => {
  it("turns markdown prefixes into blocks", () => {
    expect(shortcutFor("## ")?.type).toBe("h2");
    expect(shortcutFor("# ")?.type).toBe("h1");
    expect(shortcutFor("- ")?.type).toBe("bullet");
    expect(shortcutFor("1. ")?.type).toBe("number");
    expect(shortcutFor("[x] ")).toMatchObject({ type: "todo", checked: true });
    expect(shortcutFor("---")?.type).toBe("divider");
    expect(shortcutFor("hello ")).toBeNull();
  });
});

describe("content", () => {
  it("drops invalid blocks instead of failing", () => {
    const ok = block("p", "hi");
    expect(parseContent([ok, { id: "x", type: "script", text: "" }, null, { id: "y" }])).toEqual([ok]);
    expect(parseContent("nope")).toEqual([]);
  });

  it("rejects bad item ids", () => {
    expect(pageContentSchema.safeParse([{ id: "a", type: "item", text: "", postId: "1 or 1=1" }]).success).toBe(false);
  });

  it("numbers lists, builds the outline and counts", () => {
    const blocks = [block("h1", "A"), block("number", "x"), block("number", "y"), block("p", "two words"), block("number", "z"), block("todo", "t", { checked: true })];
    expect([...listNumbers(blocks).values()]).toEqual([1, 2, 1]);
    expect(outline(blocks).map((o) => o.text)).toEqual(["A"]);
    expect(stats(blocks)).toEqual({ words: 7, todos: 1, done: 1 });
  });

  it("exports Markdown", () => {
    const id = "0b5c7c3e-6a1f-4f5e-9a7b-1c2d3e4f5a6b";
    const md = toMarkdown("T", [block("h2", "Sub"), block("todo", "do", { checked: true }), block("item", "why", { postId: id })], {
      [id]: { title: "Post", url: "https://x.com" },
    });
    expect(md).toBe("# T\n\n### Sub\n\n- [x] do\n- [Post](https://x.com) — why\n");
  });

  it("every template is valid content", () => {
    for (const t of PAGE_TEMPLATES) expect(pageContentSchema.safeParse(t.blocks()).success).toBe(true);
  });
});

describe("blocksFromText", () => {
  it("turns pasted Markdown into blocks", async () => {
    const { blocksFromText } = await import("./pages");
    const out = blocksFromText("# A\r\n\n## B\n- one\n1. two\n- [x] done\n> q\n---\n```\nx = 1\n```\nplain");
    expect(out.map((b) => [b.type, b.text])).toEqual([
      ["h1", "A"], ["h2", "B"], ["bullet", "one"], ["number", "two"], ["todo", "done"], ["quote", "q"], ["divider", ""], ["code", "x = 1"], ["p", "plain"],
    ]);
    expect(out[4].checked).toBe(true);
  });
});
