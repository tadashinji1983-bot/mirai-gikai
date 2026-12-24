import { describe, expect, it } from "vitest";
import { decideImportAction, hasTextChanged } from "./decide-import-action";

describe("decideImportAction", () => {
  it("まだ無いときは新しく入れる", () => {
    expect(decideImportAction(null)).toBe("insert");
    expect(decideImportAction(undefined)).toBe("insert");
  });

  it("管理画面で直したものは残す", () => {
    expect(
      decideImportAction({ content_edited_at: "2026-12-24T10:00:00Z" })
    ).toBe("keep");
  });

  it("直していないものは上書きする", () => {
    expect(decideImportAction({ content_edited_at: null })).toBe("overwrite");
  });
});

describe("hasTextChanged", () => {
  const before = { title: "題名", summary: null, content: "本文" };

  it("内容が同じなら変わっていない（前後の空白と null/空文字の違いは無視）", () => {
    expect(
      hasTextChanged(
        before,
        { title: "題名 ", summary: "", content: "本文\n" },
        ["title", "summary", "content"]
      )
    ).toBe(false);
  });

  it("1つでも変わっていれば変わった", () => {
    expect(
      hasTextChanged(before, { ...before, content: "本文を直した" }, [
        "title",
        "summary",
        "content",
      ])
    ).toBe(true);
  });

  it("指定していない項目の違いは見ない", () => {
    expect(
      hasTextChanged(before, { ...before, content: "違う" }, ["title"])
    ).toBe(false);
  });
});
