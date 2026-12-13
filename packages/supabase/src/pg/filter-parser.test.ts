import { describe, expect, it } from "vitest";
import {
  parseInList,
  parseOrString,
  splitColumnPath,
} from "./filter-parser";

describe("splitColumnPath", () => {
  it("埋め込みのパスと列名に分ける", () => {
    expect(splitColumnPath("bills.bill_contents.difficulty_level")).toEqual({
      path: ["bills", "bill_contents"],
      col: "difficulty_level",
    });
    expect(splitColumnPath("id")).toEqual({ path: [], col: "id" });
  });
});

describe("parseInList", () => {
  it("括弧つきのリストを配列にする", () => {
    expect(parseInList('(a,b,"c,d")')).toEqual(["a", "b", "c,d"]);
  });
});

describe("parseOrString", () => {
  it("単純な OR を解析する", () => {
    const node = parseOrString("published_at.gte.2025-01-01,publish_at.gte.2025-01-01");
    expect(node).toMatchObject({ type: "group", mode: "or" });
    expect((node as { items: unknown[] }).items).toHaveLength(2);
  });

  it("and(...) の入れ子と引用符つきの値を解析する", () => {
    const node = parseOrString(
      'created_at.lt."2025-01-01T00:00:00+00:00",and(created_at.eq."2025-01-01T00:00:00+00:00",id.lt."abc")'
    );
    const items = (node as { items: Record<string, unknown>[] }).items;
    expect(items[0]).toMatchObject({
      type: "cond",
      col: "created_at",
      op: "lt",
      value: "2025-01-01T00:00:00+00:00",
    });
    expect(items[1]).toMatchObject({ type: "group", mode: "and" });
  });

  it("is.null と not. を解析する", () => {
    const node = parseOrString("a.is.null,b.not.eq.x");
    const items = (node as { items: Record<string, unknown>[] }).items;
    expect(items[0]).toMatchObject({ op: "is", value: null });
    expect(items[1]).toMatchObject({ op: "eq", negate: true, value: "x" });
  });
});
