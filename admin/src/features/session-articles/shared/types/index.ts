export type ArticlePublishStatus = "draft" | "published";

export type SessionArticle = {
  id: string;
  diet_session_id: string;
  slug: string;
  /** draft（下書き）/ published（公開中） */
  publish_status: ArticlePublishStatus;
  is_featured: boolean;
  kind: string;
  title: string;
  summary: string | null;
  content: string;
  /** 簡単な説明（かんたん表示用）。未入力なら null */
  simple_content: string | null;
  source_pages: string | null;
  sort_order: number;
  /** 「内容を確認しました」のチェック。取り込みで上書きされると外れる */
  is_review_completed: boolean;
  /** 管理画面で文章を直した日時。直していなければ null（取り込みで上書きされる） */
  content_edited_at: string | null;
  created_at: string;
  updated_at: string;
};

/** 画面から入力する項目 */
export type SessionArticleInput = {
  publish_status: ArticlePublishStatus;
  is_featured: boolean;
  kind: string;
  title: string;
  summary: string;
  content: string;
  simple_content: string;
  source_pages: string;
  sort_order: number;
  is_review_completed: boolean;
};
