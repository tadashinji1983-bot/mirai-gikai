import { describe, expect, it } from "vitest";
import { assignOrderNumbers, moveItem } from "./move-item";

describe("moveItem", () => {
  it("1つ下へ動かす", () => {
    expect(moveItem(["a", "b", "c"], "a", "down")).toEqual(["b", "a", "c"]);
  });
  it("1つ上へ動かす", () => {
    expect(moveItem(["a", "b", "c"], "c", "up")).toEqual(["a", "c", "b"]);
  });
  it("先頭を上へ・末尾を下へは動かせない", () => {
    expect(moveItem(["a", "b"], "a", "up")).toBeNull();
    expect(moveItem(["a", "b"], "b", "down")).toBeNull();
  });
  it("存在しない ID は null", () => {
    expect(moveItem(["a"], "x", "down")).toBeNull();
  });
  it("元の配列は変更しない", () => {
    const ids = ["a", "b"];
    moveItem(ids, "a", "down");
    expect(ids).toEqual(["a", "b"]);
  });
});

describe("assignOrderNumbers", () => {
  it("10刻みで番号を振る", () => {
    expect(assignOrderNumbers(["a", "b"])).toEqual([
      { id: "a", order: 10 },
      { id: "b", order: 20 },
    ]);
  });
});
