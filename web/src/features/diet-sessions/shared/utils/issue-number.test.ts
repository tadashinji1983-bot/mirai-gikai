import { describe, expect, it } from "vitest";
import {
  issueShareImagePath,
  parseIssueNumber,
  parseIssueNumberParam,
} from "./issue-number";

describe("parseIssueNumber", () => {
  it("No.39 から 39 を取り出す", () => {
    expect(parseIssueNumber("なかやま議会だより No.39")).toBe(39);
  });
  it("No 39・NO.40・全角にも対応する", () => {
    expect(parseIssueNumber("議会だより No 39")).toBe(39);
    expect(parseIssueNumber("議会だより NO.40")).toBe(40);
    expect(
      parseIssueNumber("議会だより Ｎｏ．４０".replace("Ｎｏ．", "No."))
    ).toBe(40);
    expect(parseIssueNumber("議会だより No.４１")).toBe(41);
  });
  it("第40号 形式にも対応する", () => {
    expect(parseIssueNumber("議会だより第40号")).toBe(40);
  });
  it("読み取れなければ null", () => {
    expect(parseIssueNumber(null)).toBeNull();
    expect(parseIssueNumber("")).toBeNull();
    expect(parseIssueNumber("議会だより")).toBeNull();
    expect(parseIssueNumber("No.0")).toBeNull();
  });
});

describe("parseIssueNumberParam", () => {
  it("数字だけを受け付ける", () => {
    expect(parseIssueNumberParam("40")).toBe(40);
    expect(parseIssueNumberParam("0")).toBeNull();
    expect(parseIssueNumberParam("4a")).toBeNull();
    expect(parseIssueNumberParam("12345")).toBeNull();
    expect(parseIssueNumberParam(null)).toBeNull();
  });
});

describe("issueShareImagePath", () => {
  it("号数があればパスを返す", () => {
    expect(issueShareImagePath(40)).toBe("/api/og/issue?n=40");
    expect(issueShareImagePath(null)).toBeNull();
  });
});
