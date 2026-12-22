import { describe, expect, it } from "vitest";
import { resolveSessionFilter } from "./resolve-session-filter";

const sessions = [
  { id: "a", is_active: false },
  { id: "b", is_active: true },
];

describe("resolveSessionFilter", () => {
  it("all なら、すべての会期（null）", () => {
    expect(resolveSessionFilter("all", sessions)).toBeNull();
  });

  it("存在する会期のIDなら、そのID", () => {
    expect(resolveSessionFilter("a", sessions)).toBe("a");
  });

  it("指定がなければ、表示中の会期", () => {
    expect(resolveSessionFilter(undefined, sessions)).toBe("b");
  });

  it("存在しないIDも、表示中の会期", () => {
    expect(resolveSessionFilter("zzz", sessions)).toBe("b");
  });

  it("表示中の会期がなければ、すべての会期（null）", () => {
    expect(
      resolveSessionFilter(undefined, [{ id: "a", is_active: false }])
    ).toBeNull();
    expect(resolveSessionFilter(undefined, [])).toBeNull();
  });
});
