import { describe, expect, it } from "vitest";
import { validateMinutesInput } from "./validate-minutes-input";

const base = {
  title: "令和7年第3回定例会会議録",
  meetingDate: "2025-06-11",
  sourceUrl: "https://example.jp/a.pdf",
  fileSize: 1000,
};

describe("validateMinutesInput", () => {
  it("正しい入力は、そのまま整えて返す", () => {
    expect(validateMinutesInput({ ...base, title: " 名前 " })).toEqual({
      title: "名前",
      meetingDate: "2025-06-11",
      sourceUrl: "https://example.jp/a.pdf",
    });
  });

  it("日付とアドレスは、空でもよい", () => {
    expect(
      validateMinutesInput({ ...base, meetingDate: "", sourceUrl: "" })
    ).toEqual({ title: base.title, meetingDate: null, sourceUrl: null });
  });

  it.each([
    ["名前が空", { title: " " }],
    ["PDFが無い", { fileSize: 0 }],
    ["PDFが大きすぎる", { fileSize: 5 * 1024 * 1024 }],
    ["日付の形式が違う", { meetingDate: "2025/6/11" }],
    ["アドレスがhttpsでない", { sourceUrl: "http://example.jp" }],
  ])("%s ときはエラー", (_name, over) => {
    expect(validateMinutesInput({ ...base, ...over })).toHaveProperty("error");
  });
});
