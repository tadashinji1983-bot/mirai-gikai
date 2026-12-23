import { describe, expect, it } from "vitest";
import type { SessionArticle } from "../types";
import { groupArticlesByKind } from "./article-kind";

const article = (
  slug: string,
  kind: string,
  sort_order = 0
): SessionArticle => ({
  id: slug,
  diet_session_id: "s1",
  slug,
  kind,
  title: slug,
  summary: null,
  publish_status: "published",
  is_featured: false,
  content: "本文",
  simple_content: null,
  source_pages: null,
  sort_order,
  created_at: "2026-11-01T00:00:00Z",
  updated_at: "2026-11-01T00:00:00Z",
});

describe("groupArticlesByKind", () => {
  it("種類の並び順（ダイアリー→一般質問→…→傍聴案内）で返す", () => {
    const groups = groupArticlesByKind([
      article("g", "guide"),
      article("q", "general_question"),
      article("d", "diary"),
    ]);
    expect(groups.map((g) => g.kind)).toEqual([
      "diary",
      "general_question",
      "guide",
    ]);
  });

  it("記事がない種類は出さない", () => {
    expect(groupArticlesByKind([])).toEqual([]);
    const groups = groupArticlesByKind([article("c", "committee")]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.label).toBe("委員会の活動");
  });

  it("同じ種類の中は sort_order の昇順", () => {
    const groups = groupArticlesByKind([
      article("b", "committee", 20),
      article("a", "committee", 10),
      article("c", "committee", 30),
    ]);
    expect(groups[0]?.articles.map((a) => a.slug)).toEqual(["a", "b", "c"]);
  });

  it("知らない種類は「その他」として最後にまとめる", () => {
    const groups = groupArticlesByKind([
      article("x", "unknown-kind"),
      article("d", "diary"),
    ]);
    expect(groups.map((g) => g.label)).toEqual(["議会ダイアリー", "その他"]);
    expect(groups[1]?.articles[0]?.slug).toBe("x");
  });

  it("まち・ひとインタビューは特集の前に並ぶ", () => {
    const groups = groupArticlesByKind([
      article("f", "feature"),
      article("i", "interview"),
    ]);
    expect(groups.map((g) => g.label)).toEqual([
      "まち・ひとインタビュー",
      "特集",
    ]);
  });

  it("元の配列を並べ替えない", () => {
    const input = [article("b", "diary", 2), article("a", "diary", 1)];
    groupArticlesByKind(input);
    expect(input.map((a) => a.slug)).toEqual(["b", "a"]);
  });
});
