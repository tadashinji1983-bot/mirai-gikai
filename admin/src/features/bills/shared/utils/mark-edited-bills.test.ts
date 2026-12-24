import { describe, expect, it } from "vitest";
import { markEditedBills } from "./mark-edited-bills";

describe("markEditedBills", () => {
  it("書き換えの記録がある議案だけ true にする", () => {
    const result = markEditedBills([{ id: "a" }, { id: "b" }], ["b"]);
    expect(result).toEqual([
      { id: "a", hasEditedContent: false },
      { id: "b", hasEditedContent: true },
    ]);
  });

  it("記録が無ければ、すべて false", () => {
    expect(markEditedBills([{ id: "a" }], [])[0].hasEditedContent).toBe(false);
  });

  it("一覧に無いIDは無視する", () => {
    expect(markEditedBills([{ id: "a" }], ["x"])).toEqual([
      { id: "a", hasEditedContent: false },
    ]);
  });
});
