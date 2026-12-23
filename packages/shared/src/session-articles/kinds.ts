/**
 * 議会だより記事の種類と、画面に出す見出し。
 * 配列の順が、公開画面での並び順（web と admin で共有する）。
 */
export const ARTICLE_KIND_LABELS = [
  { kind: "vote", label: "採決状況" },
  { kind: "diary", label: "議会ダイアリー" },
  { kind: "general_question", label: "一般質問" },
  { kind: "petition", label: "請願・陳情" },
  { kind: "committee", label: "委員会の活動" },
  { kind: "training", label: "視察・研修・要望活動" },
  { kind: "interview", label: "まち・ひとインタビュー" },
  { kind: "feature", label: "特集" },
  { kind: "guide", label: "傍聴案内" },
  { kind: "other", label: "その他" },
] as const;

export type ArticleKind = (typeof ARTICLE_KIND_LABELS)[number]["kind"];

export function isArticleKind(value: string): value is ArticleKind {
  return ARTICLE_KIND_LABELS.some((k) => k.kind === value);
}

/** 種類の見出し。知らない種類は「その他」。 */
export function getArticleKindLabel(kind: string): string {
  return ARTICLE_KIND_LABELS.find((k) => k.kind === kind)?.label ?? "その他";
}
