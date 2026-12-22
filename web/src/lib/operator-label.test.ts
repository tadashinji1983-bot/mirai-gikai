import { describe, expect, it } from "vitest";
import { operatorLabel } from "./operator-label";

describe("operatorLabel", () => {
  it("設定されていれば、そのまま（前後の空白は除く）", () => {
    expect(operatorLabel(" 山田太郎 ")).toBe("山田太郎");
  });

  it("未設定・空・空白だけなら「（準備中）」", () => {
    expect(operatorLabel(undefined)).toBe("（準備中）");
    expect(operatorLabel(null)).toBe("（準備中）");
    expect(operatorLabel("")).toBe("（準備中）");
    expect(operatorLabel("   ")).toBe("（準備中）");
  });
});
