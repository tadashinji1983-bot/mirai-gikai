import { describe, expect, it } from "vitest";
import { parseMemberNames } from "./parse-member-names";

describe("parseMemberNames", () => {
  it("1行に1人ずつ、順番のまま返す", () => {
    expect(parseMemberNames("甲\n乙\n丙")).toEqual(["甲", "乙", "丙"]);
  });
  it("空白・空行・重複を取り除く", () => {
    expect(parseMemberNames(" 甲 \n\n乙\r\n甲\n  \n")).toEqual(["甲", "乙"]);
  });
  it("空なら空配列", () => {
    expect(parseMemberNames("")).toEqual([]);
  });
});
