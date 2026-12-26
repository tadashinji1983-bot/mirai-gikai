import { describe, expect, it } from "vitest";
import { normalizeRubyWord, parseRubyDictionary } from "./ruby-dictionary";

describe("parseRubyDictionary", () => {
  it("「言葉＝読み」を読み取る（全角・半角どちらの＝でもよい）", () => {
    const { entries, errors } = parseRubyDictionary(
      "中山町＝なかやままち\n村山 隆=むらやま たかし"
    );
    expect(errors).toEqual([]);
    expect(entries).toHaveLength(2);
    expect(entries).toContainEqual({ word: "村山隆", reading: "むらやまたかし" });
    expect(entries).toContainEqual({ word: "中山町", reading: "なかやままち" });
  });

  it("空行と#で始まる行は無視する", () => {
    const { entries, errors } = parseRubyDictionary(
      "# メモ\n\n＃ 全角のメモ\n中山町＝なかやままち\n"
    );
    expect(errors).toEqual([]);
    expect(entries).toHaveLength(1);
  });

  it("区切りがない行、読みが空の行、読みに漢字がある行は errors に入れる", () => {
    const { entries, errors } = parseRubyDictionary(
      "中山町\n中山町＝\n中山町＝中山\n村山＝むらやま"
    );
    expect(errors.map((e) => e.line)).toEqual([1, 2, 3]);
    expect(entries).toEqual([{ word: "村山", reading: "むらやま" }]);
  });

  it("同じ言葉は、後に書いたものを使う", () => {
    const { entries } = parseRubyDictionary("中山町＝ちゅうざんまち\n中山町＝なかやままち");
    expect(entries).toEqual([{ word: "中山町", reading: "なかやままち" }]);
  });

  it("長い言葉を先に並べる", () => {
    const { entries } = parseRubyDictionary("中山＝なかやま\n中山町＝なかやままち");
    expect(entries.map((e) => e.word)).toEqual(["中山町", "中山"]);
  });

  it("読みの中の最初の＝だけを区切りにする", () => {
    const { errors } = parseRubyDictionary("a＝b＝c");
    expect(errors).toHaveLength(1);
  });
});

describe("normalizeRubyWord", () => {
  it("半角・全角の空白を取り除く", () => {
    expect(normalizeRubyWord("村山 隆")).toBe("村山隆");
    expect(normalizeRubyWord("村山　隆")).toBe("村山隆");
  });
});
