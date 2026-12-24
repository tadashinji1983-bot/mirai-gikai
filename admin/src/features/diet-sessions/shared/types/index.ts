export type DietSession = {
  id: string;
  name: string;
  slug: string | null;
  shugiin_url: string | null;
  /** 出典の名前（例: なかやま議会だより No.39） */
  source_label: string | null;
  /** 出典の発行日（YYYY-MM-DD） */
  source_published_on: string | null;
  /** 傍聴案内。改行はそのまま表示する */
  visitor_guide: string | null;
  /** 過去の議会ページ上部の画像URL。null なら会期名入りの画像を自動生成する */
  hero_image_url: string | null;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type CreateDietSessionInput = {
  name: string;
  slug: string | null;
  shugiin_url: string | null;
  source_label: string | null;
  source_published_on: string | null;
  visitor_guide: string | null;
  start_date: string;
  end_date: string;
};

export type UpdateDietSessionInput = {
  id: string;
  name: string;
  slug: string | null;
  shugiin_url: string | null;
  source_label: string | null;
  source_published_on: string | null;
  visitor_guide: string | null;
  start_date: string;
  end_date: string;
};

export type DeleteDietSessionInput = {
  id: string;
};
