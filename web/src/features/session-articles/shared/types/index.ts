/** 会期の「議会だより記事」（議案以外の記事） */
export type SessionArticle = {
  id: string;
  diet_session_id: string;
  /** 会期の中で一意な識別子 */
  slug: string;
  kind: string;
  title: string;
  summary: string | null;
  /** draft（下書き）/ published（公開中）。公開サイトには published だけを出す */
  publish_status: string;
  /** 注目の記事（トップに出す） */
  is_featured: boolean;
  /** 本文（Markdown） */
  content: string;
  /** 簡単な説明（Markdown）。未入力なら null で、かんたん表示でも本文を出す */
  simple_content: string | null;
  /** 出典のページ（例: P16〜P17） */
  source_pages: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};
