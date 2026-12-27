import { describe, expect, it } from "vitest";
import { toUnitVector } from "./embedding-vector";

describe("toUnitVector", () => {
  it("先頭の指定の長さにして、長さ1に整える", () => {
    const v = toUnitVector([3, 4, 100, 100], 2);
    expect(v).toEqual([0.6, 0.8]);
  });

  it("長さが足りないときは、エラー", () => {
    expect(() => toUnitVector([1, 2], 3)).toThrow();
  });

  it("すべて0のときは、エラー", () => {
    expect(() => toUnitVector([0, 0], 2)).toThrow();
  });
});
