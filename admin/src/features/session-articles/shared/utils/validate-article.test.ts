import { describe, expect, it } from "vitest";
import type { SessionArticleInput } from "../types";
import { generateArticleSlug, validateArticleInput } from "./validate-article";

const valid: SessionArticleInput = {
  publish_status: "draft",
  is_featured: false,
  kind: "committee",
  title: "委員会の報告",
  summary: "",
  content: "本文です",
  simple_content: "",
  source_pages: "P20",
  sort_order: 10,
  is_review_completed: false,
};

describe("validateArticleInput", () => {
  it("正しい入力はエラーなし", () => {
    expect(validateArticleInput(valid)).toBeNull();
  });

  it("知らない種類はエラー", () => {
    expect(validateArticleInput({ ...valid, kind: "xxx" })).toMatch(/種類/);
  });

  it("タイトルが空（空白だけ）はエラー", () => {
    expect(validateArticleInput({ ...valid, title: "  " })).toMatch(/タイトル/);
  });

  it("タイトルが長すぎるとエラー", () => {
    expect(validateArticleInput({ ...valid, title: "あ".repeat(101) })).toMatch(
      /100文字/
    );
  });

  it("本文が空はエラー", () => {
    expect(validateArticleInput({ ...valid, content: "\n " })).toMatch(/本文/);
  });

  it("並び順が整数でないとエラー", () => {
    expect(validateArticleInput({ ...valid, sort_order: 1.5 })).toMatch(
      /並び順/
    );
    expect(validateArticleInput({ ...valid, sort_order: Number.NaN })).toMatch(
      /並び順/
    );
  });
});

describe("generateArticleSlug", () => {
  it("半角英小文字・数字・ハイフンだけで作る", () => {
    for (const r of [0, 0.5, 0.999999]) {
      expect(generateArticleSlug(() => r)).toMatch(/^a-[a-z0-9]{6}$/);
    }
  });
});
