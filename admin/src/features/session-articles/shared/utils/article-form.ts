import type { SessionArticle, SessionArticleInput } from "../types";

/** 新しい記事の、入力欄の初期値 */
export function emptyArticleForm(sortOrder: number): SessionArticleInput {
  return {
    publish_status: "draft",
    is_featured: false,
    kind: "committee",
    title: "",
    summary: "",
    content: "",
    simple_content: "",
    source_pages: "",
    sort_order: sortOrder,
    is_review_completed: false,
  };
}

/** 保存済みの記事を、入力欄の値に直す（null は空文字にする） */
export function articleToForm(a: SessionArticle): SessionArticleInput {
  return {
    publish_status: a.publish_status,
    is_featured: a.is_featured,
    kind: a.kind,
    title: a.title,
    summary: a.summary ?? "",
    content: a.content,
    simple_content: a.simple_content ?? "",
    source_pages: a.source_pages ?? "",
    sort_order: a.sort_order,
    is_review_completed: a.is_review_completed,
  };
}

/** 次の記事の並び順（いまの最大値の次。10刻み） */
export function nextArticleSortOrder(
  articles: readonly Pick<SessionArticle, "sort_order">[]
): number {
  return articles.reduce((max, a) => Math.max(max, a.sort_order), 0) + 10;
}
