import { describe, expect, it } from "vitest";
import { budgetSheet, coerce, column, parseGrid, parseSheet, row, sheetSchema, toCsv, total, viewRows } from "./sheets";
import { PAGE_TEMPLATES, validateContent } from "./page-templates";

describe("sheets", () => {
  it("coerces values to the column type", () => {
    expect(coerce("number", "₹1,500.5")).toBe(1500.5);
    expect(coerce("number", "abc")).toBeNull();
    expect(coerce("checkbox", "yes")).toBe(true);
    expect(coerce("checkbox", "")).toBe(false);
    expect(coerce("date", "2026-12-15")).toBe("2026-12-15");
    expect(coerce("date", "15/12/2026")).toBeNull();
  });

  it("sorts (empties last), filters and totals", () => {
    const name = column("Name");
    const n = column("N", "number", { total: "sum" });
    const sheet = { columns: [name, n], rows: [row({ [name.id]: "b", [n.id]: 2 }), row({ [name.id]: "a" }), row({ [name.id]: "c", [n.id]: 10 })] };
    const asc = viewRows(sheet, { sort: { columnId: n.id, dir: "asc" } }).map((r) => r.cells[name.id]);
    const desc = viewRows(sheet, { sort: { columnId: n.id, dir: "desc" } }).map((r) => r.cells[name.id]);
    expect(asc).toEqual(["b", "c", "a"]);
    expect(desc).toEqual(["c", "b", "a"]);
    expect(viewRows(sheet, { query: "C" }).length).toBe(1);
    expect(total(n, sheet.rows)).toBe("12");
    expect(total({ ...n, total: "avg" }, sheet.rows)).toBe("6");
  });

  it("parses pasted tab- and comma-separated text, with quotes", () => {
    expect(parseGrid("a\tb\n1\t2\n")).toEqual([["a", "b"], ["1", "2"]]);
    expect(parseGrid('x,"y, z"\n"say ""hi""",2')).toEqual([["x", "y, z"], ['say "hi"', "2"]]);
  });

  it("exports CSV that can't run formulas", () => {
    const c = column("Name");
    const csv = toCsv({ columns: [c], rows: [row({ [c.id]: "=HYPERLINK(1)" }), row({ [c.id]: 'a "b", c' })] });
    expect(csv).toBe(`Name\r\n'=HYPERLINK(1)\r\n"a ""b"", c"\r\n`);
  });

  it("drops invalid stored data and validates templates", () => {
    const b = budgetSheet();
    expect(sheetSchema.safeParse(b).success).toBe(true);
    expect(parseSheet({ columns: [{ id: "x", name: "X", type: "nope" }], rows: "bad" })).toEqual({ columns: [], rows: [] });
    for (const t of PAGE_TEMPLATES) expect(validateContent(t.kind, t.content("2026-12-15")).ok).toBe(true);
    expect(validateContent("sheet", [{ id: "a", type: "p", text: "" }]).ok).toBe(false);
    expect(validateContent("doc", { columns: [], rows: [] }).ok).toBe(false);
  });
});
