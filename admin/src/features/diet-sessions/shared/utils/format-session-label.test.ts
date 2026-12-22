import { describe, expect, it } from "vitest";
import { formatSessionLabel } from "./format-session-label";

describe("formatSessionLabel", () => {
  it("出典があれば、会期名のあとに（）で添える", () => {
    expect(
      formatSessionLabel({
        name: "9月定例会",
        source_label: "なかやま議会だより No.39",
      })
    ).toBe("9月定例会（なかやま議会だより No.39）");
  });

  it("出典がない・空白だけなら、会期名のまま", () => {
    expect(formatSessionLabel({ name: "9月定例会" })).toBe("9月定例会");
    expect(formatSessionLabel({ name: "9月定例会", source_label: null })).toBe(
      "9月定例会"
    );
    expect(formatSessionLabel({ name: "9月定例会", source_label: "  " })).toBe(
      "9月定例会"
    );
  });
});
