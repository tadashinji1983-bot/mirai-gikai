import { describe, expect, it } from "vitest";
import {
  buildMinutesChunks,
  chunkEmbeddingInput,
  normalizeJapaneseText,
  splitIntoSpeeches,
  splitTextBySentence,
} from "./split-minutes";

describe("normalizeJapaneseText", () => {
  it("日本語どうしのあいだの余計な空白を取る", () => {
    expect(normalizeJapaneseText("教 育 長 （ 渡 邉 斉 君 ） 中 山町")).toBe(
      "教育長（渡邉斉君）中山町"
    );
  });

  it("英数字どうしの空白は残し、日本語との境目は取る", () => {
    expect(normalizeJapaneseText("PDCA cycle の 実施")).toBe("PDCA cycleの実施");
  });
});

describe("splitIntoSpeeches", () => {
  const pages = [
    "令和７年第３回定例会会議録\n出席した議員は次のとおり",
    "6\n議長（鎌上徹君）これから会議を開きます。\n本日の日程は次のとおりです。\n９番（渡邊史君）質問が\nあります。\n町長（佐藤俊晴君）お答えします。",
  ];

  it("発言者ごとに分け、折り返しの行をつなぐ", () => {
    const speeches = splitIntoSpeeches(pages);
    expect(speeches.map((s) => s.speaker)).toEqual([
      "",
      "議長（鎌上徹君）",
      "９番（渡邊史君）",
      "町長（佐藤俊晴君）",
    ]);
    expect(speeches[1].text).toBe("これから会議を開きます。本日の日程は次のとおりです。");
    expect(speeches[2].text).toBe("質問があります。");
  });

  it("ページ番号だけの行は捨て、発言の始まりのページを記録する", () => {
    const speeches = splitIntoSpeeches(pages);
    expect(speeches[0].page).toBe(1);
    expect(speeches[1].page).toBe(2);
    expect(speeches.some((s) => s.text === "6")).toBe(false);
  });

  it("空のページでも止まらない", () => {
    expect(splitIntoSpeeches(["", "  "])).toEqual([]);
  });
});

describe("splitTextBySentence", () => {
  it("文の切れ目で、長さの上限以内に分ける", () => {
    const text = "あいうえお。かきくけこ。さしすせそ。";
    expect(splitTextBySentence(text, 12)).toEqual(["あいうえお。かきくけこ。", "さしすせそ。"]);
  });

  it("1文が長すぎるときは文字数で区切る", () => {
    expect(splitTextBySentence("あ".repeat(25), 10).map((c) => c.length)).toEqual([10, 10, 5]);
  });
});

describe("buildMinutesChunks / chunkEmbeddingInput", () => {
  it("発言者とページを引き継ぐ", () => {
    const chunks = buildMinutesChunks(["町長（佐藤俊晴君）お答えします。"]);
    expect(chunks).toEqual([
      { page: 1, speaker: "町長（佐藤俊晴君）", content: "お答えします。" },
    ]);
    expect(chunkEmbeddingInput(chunks[0])).toBe("町長（佐藤俊晴君） お答えします。");
  });
});
