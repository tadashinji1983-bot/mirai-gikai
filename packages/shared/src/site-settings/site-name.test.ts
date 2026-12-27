import { describe, expect, it } from "vitest";
import {
  fitTitleFontSize,
  isValidShareHashtag,
  normalizeShareHashtag,
  toShareHashtagText,
  withSiteName,
} from "./site-name";

describe("withSiteName", () => {
  it("タイトルの後ろに「 | サイト名」をつける", () => {
    expect(withSiteName("利用規約", "議会だよりのみらい＠中山町")).toBe(
      "利用規約 | 議会だよりのみらい＠中山町"
    );
  });
});

describe("normalizeShareHashtag", () => {
  it("先頭の # と ＃ と空白を取り除く", () => {
    expect(normalizeShareHashtag("#議会だより")).toBe("議会だより");
    expect(normalizeShareHashtag("＃議会だより ")).toBe("議会だより");
    expect(normalizeShareHashtag("  議会だより")).toBe("議会だより");
  });

  it("空白だけなら空文字", () => {
    expect(normalizeShareHashtag("  ")).toBe("");
  });
});

describe("isValidShareHashtag", () => {
  it("空は有効（ハッシュタグをつけない）", () => {
    expect(isValidShareHashtag("")).toBe(true);
    expect(isValidShareHashtag("#")).toBe(true);
  });

  it("日本語・英数字・長音は有効", () => {
    expect(isValidShareHashtag("議会だよりのみらい")).toBe(true);
    expect(isValidShareHashtag("#Nakayama_dayori")).toBe(true);
    expect(isValidShareHashtag("ミライ議会ー")).toBe(true);
  });

  it("途中の空白や記号は無効", () => {
    expect(isValidShareHashtag("議会 だより")).toBe(false);
    expect(isValidShareHashtag("議会#だより")).toBe(false);
    expect(isValidShareHashtag("議会！")).toBe(false);
  });
});

describe("toShareHashtagText", () => {
  it("#をつけた形にする", () => {
    expect(toShareHashtagText("議会だよりのみらい")).toBe("#議会だよりのみらい");
    expect(toShareHashtagText("#議会だよりのみらい")).toBe(
      "#議会だよりのみらい"
    );
  });

  it("空なら空文字", () => {
    expect(toShareHashtagText("")).toBe("");
  });
});

describe("fitTitleFontSize", () => {
  const options = { maxFontSize: 84, maxWidth: 1040, letterSpacing: 4 };

  it("短い名前は、基準の大きさのまま", () => {
    expect(fitTitleFontSize("中山町", options)).toBe(84);
  });

  it("長い名前は、幅に収まるまで小さくする", () => {
    const text = "議会だよりのみらい＠中山町";
    const size = fitTitleFontSize(text, options);
    expect(size).toBeLessThan(84);
    expect([...text].length * (size + options.letterSpacing)).toBeLessThanOrEqual(
      options.maxWidth
    );
  });

  it("空文字でも1以上を返す", () => {
    expect(fitTitleFontSize("", options)).toBeGreaterThanOrEqual(1);
  });
});
