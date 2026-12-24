import { describe, expect, it } from "vitest";
import type { SessionArticle } from "../types";
import {
  articleToForm,
  emptyArticleForm,
  nextArticleSortOrder,
} from "./article-form";

const article: SessionArticle = {
  id: "1",
  diet_session_id: "s",
  slug: "a",
  publish_status: "published",
  is_featured: true,
  kind: "diary",
  title: "題",
  summary: null,
  content: "本文",
  simple_content: null,
  source_pages: null,
  sort_order: 30,
  is_review_completed: true,
  content_edited_at: null,
  created_at: "",
  updated_at: "",
};

describe("article-form", () => {
  it("新規は下書きで、並び順を引き継ぐ", () => {
    const f = emptyArticleForm(50);
    expect(f.publish_status).toBe("draft");
    expect(f.sort_order).toBe(50);
    expect(f.title).toBe("");
  });

  it("保存済みの記事を入力欄に直すとき、null は空文字になる", () => {
    const f = articleToForm(article);
    expect(f.summary).toBe("");
    expect(f.simple_content).toBe("");
    expect(f.source_pages).toBe("");
    expect(f.title).toBe("題");
    expect(f.is_review_completed).toBe(true);
  });

  it("次の並び順は、最大値+10（記事が無ければ10）", () => {
    expect(nextArticleSortOrder([])).toBe(10);
    expect(nextArticleSortOrder([{ sort_order: 20 }, { sort_order: 70 }])).toBe(
      80
    );
  });
});
