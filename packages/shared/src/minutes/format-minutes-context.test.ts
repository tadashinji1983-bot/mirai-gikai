import { describe, expect, it } from "vitest";
import {
  buildMinutesContextSection,
  formatMeetingDate,
  formatMinutesCitation,
  MAX_MINUTES_CONTEXT_CHARS,
  type MinutesHit,
} from "./format-minutes-context";

const hit = (over: Partial<MinutesHit> = {}): MinutesHit => ({
  title: "令和7年第3回定例会会議録",
  meeting_date: "2025-06-11",
  page: 13,
  speaker: "町長（佐藤俊晴君）",
  content: "お答えします。",
  similarity: 0.6,
  ...over,
});

describe("formatMeetingDate", () => {
  it("日付を読みやすくする", () => {
    expect(formatMeetingDate("2025-06-11")).toBe("2025年6月11日");
  });
  it("日付が無ければ空文字", () => {
    expect(formatMeetingDate(null)).toBe("");
  });
});

describe("formatMinutesCitation", () => {
  it("会議名・日付・ページ・発言者を並べる", () => {
    expect(formatMinutesCitation(hit())).toBe(
      "令和7年第3回定例会会議録 2025年6月11日 p.13 町長（佐藤俊晴君）"
    );
  });
  it("日付や発言者が無いときは、省く", () => {
    expect(formatMinutesCitation(hit({ meeting_date: null, speaker: "" }))).toBe(
      "令和7年第3回定例会会議録 p.13"
    );
  });
});

describe("buildMinutesContextSection", () => {
  it("近い順に、出典つきで並べる", () => {
    const out = buildMinutesContextSection([
      hit({ content: "B", similarity: 0.4 }),
      hit({ content: "A", similarity: 0.7 }),
    ]);
    expect(out.indexOf("A")).toBeLessThan(out.indexOf("B\n"));
    expect(out).toContain("【令和7年第3回定例会会議録 2025年6月11日 p.13 町長（佐藤俊晴君）】");
  });

  it("近さが低い発言だけなら、空文字", () => {
    expect(buildMinutesContextSection([hit({ similarity: 0.1 })])).toBe("");
    expect(buildMinutesContextSection([])).toBe("");
  });

  it("文字数の上限を超えない（1件目は必ず入る）", () => {
    const long = "あ".repeat(MAX_MINUTES_CONTEXT_CHARS - 10);
    const out = buildMinutesContextSection([
      hit({ content: long, similarity: 0.9 }),
      hit({ content: "いいい", similarity: 0.8 }),
    ]);
    expect(out).toContain(long);
    expect(out).not.toContain("いいい");
  });
});
