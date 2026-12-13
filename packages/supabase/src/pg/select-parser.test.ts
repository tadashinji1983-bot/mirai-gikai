import { describe, expect, it } from "vitest";
import { parseSelect } from "./select-parser";

describe("parseSelect", () => {
  it("未指定・空文字は * になる", () => {
    expect(parseSelect(undefined)).toEqual([{ kind: "star" }]);
    expect(parseSelect("")).toEqual([{ kind: "star" }]);
    expect(parseSelect("*")).toEqual([{ kind: "star" }]);
  });

  it("列の一覧と別名を解析する", () => {
    expect(parseSelect("id, name, total:count")).toEqual([
      { kind: "column", name: "id", alias: "id", cast: undefined },
      { kind: "column", name: "name", alias: "name", cast: undefined },
      { kind: "column", name: "count", alias: "total", cast: undefined },
    ]);
  });

  it("埋め込み（!inner・別名・入れ子・改行）を解析する", () => {
    const items = parseSelect(`
      *,
      bill:bills!inner(id, name),
      interview_sessions!inner(interview_configs!inner(bill_id))
    `);
    expect(items[0]).toEqual({ kind: "star" });
    expect(items[1]).toMatchObject({
      kind: "embed",
      table: "bills",
      alias: "bill",
      inner: true,
    });
    expect(items[2]).toMatchObject({
      kind: "embed",
      table: "interview_sessions",
      inner: true,
    });
    const nested = (items[2] as { items: unknown[] }).items[0];
    expect(nested).toMatchObject({
      kind: "embed",
      table: "interview_configs",
      inner: true,
    });
  });

  it("!inner 以外の指定は外部キーのヒントになる", () => {
    const [item] = parseSelect("tags!tag_id(id)");
    expect(item).toMatchObject({ kind: "embed", hint: "tag_id", inner: false });
  });

  it("括弧が閉じていない場合はエラー", () => {
    expect(() => parseSelect("a(b")).toThrow();
  });
});
