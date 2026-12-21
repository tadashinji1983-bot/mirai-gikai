export type SessionArticle = {
  id: string;
  diet_session_id: string;
  slug: string;
  kind: string;
  title: string;
  summary: string | null;
  content: string;
  source_pages: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

/** 画面から入力する項目 */
export type SessionArticleInput = {
  kind: string;
  title: string;
  summary: string;
  content: string;
  source_pages: string;
  sort_order: number;
};
