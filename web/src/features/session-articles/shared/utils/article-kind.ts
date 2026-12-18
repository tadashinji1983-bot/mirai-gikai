import type { SessionArticle } from "../types";

/** 記事の種類と、画面に出す見出し。配列の順が、画面での並び順。 */
export const ARTICLE_KIND_LABELS = [
  { kind: "diary", label: "議会ダイアリー" },
  { kind: "general_question", label: "一般質問" },
  { kind: "petition", label: "請願・陳情" },
  { kind: "committee", label: "委員会の活動" },
  { kind: "training", label: "視察・研修・要望活動" },
  { kind: "feature", label: "特集" },
  { kind: "guide", label: "傍聴案内" },
] as const;

const OTHER_LABEL = "その他";

export type ArticleGroup = {
  kind: string;
  label: string;
  articles: SessionArticle[];
};

/**
 * 記事を種類ごとにまとめる。
 * 種類の並びは ARTICLE_KIND_LABELS の順。知らない種類は「その他」にまとめて最後に置く。
 * 同じ種類の中では、sort_order の昇順（同じなら、元の並びのまま）。
 * 記事がない種類は、グループを作らない。
 */
export function groupArticlesByKind(
  articles: SessionArticle[]
): ArticleGroup[] {
  const known = new Set<string>(ARTICLE_KIND_LABELS.map((k) => k.kind));
  const sorted = [...articles].sort((a, b) => a.sort_order - b.sort_order);

  const groups: ArticleGroup[] = ARTICLE_KIND_LABELS.map(({ kind, label }) => ({
    kind,
    label,
    articles: sorted.filter((a) => a.kind === kind),
  }));
  groups.push({
    kind: "other",
    label: OTHER_LABEL,
    articles: sorted.filter((a) => !known.has(a.kind)),
  });

  return groups.filter((g) => g.articles.length > 0);
}
