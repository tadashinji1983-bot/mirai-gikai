import {
  ARTICLE_KIND_LABELS,
  isArticleKind,
} from "@mirai-gikai/shared/session-articles/kinds";
import type { SessionArticle } from "../types";

export type ArticleGroup = {
  kind: string;
  label: string;
  articles: SessionArticle[];
};

/**
 * 記事を種類ごとにまとめる。
 * 種類の並びは ARTICLE_KIND_LABELS の順。知らない種類は「その他」にまとめる。
 * 同じ種類の中では、sort_order の昇順（同じなら、元の並びのまま）。
 * 記事がない種類は、グループを作らない。
 */
export function groupArticlesByKind(
  articles: SessionArticle[]
): ArticleGroup[] {
  const sorted = [...articles].sort((a, b) => a.sort_order - b.sort_order);

  return ARTICLE_KIND_LABELS.map(({ kind, label }) => ({
    kind,
    label,
    articles: sorted.filter((a) =>
      kind === "other"
        ? !isArticleKind(a.kind) || a.kind === "other"
        : a.kind === kind
    ),
  })).filter((g) => g.articles.length > 0);
}
