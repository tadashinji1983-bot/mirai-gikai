import type { Database } from "@mirai-gikai/supabase";

export type Bill = Database["public"]["Tables"]["bills"]["Row"];
export type BillInsert = Database["public"]["Tables"]["bills"]["Insert"];
export type BillUpdate = Database["public"]["Tables"]["bills"]["Update"];

export type BillStatus = Database["public"]["Enums"]["bill_status_enum"];
export type BillPublishStatus =
  Database["public"]["Enums"]["bill_publish_status"];
export type OriginatingHouse = Database["public"]["Enums"]["house_enum"];
export type BillArticleKind = Database["public"]["Enums"]["bill_article_kind"];

export type BillWithContent = Bill & {
  bill_content?: Database["public"]["Tables"]["bill_contents"]["Row"];
};

export type BillWithDietSession = Bill & {
  diet_sessions: { name: string } | null;
};

/** 一覧用: 管理画面で文章を書き換えたことがあるか（やさしい版・詳しい版のどちらか）を足したもの */
export type BillListItem = BillWithDietSession & {
  hasEditedContent: boolean;
};

import type { SortConfig } from "@/lib/sort";

// ソート関連の型定義
export type BillSortField =
  | "display_order"
  | "created_at"
  | "submitted_date"
  | "status_order"
  | "publish_status_order";

export const BILL_SORT_FIELDS: readonly BillSortField[] = [
  "display_order",
  "created_at",
  "submitted_date",
  "status_order",
  "publish_status_order",
] as const;

export type BillSortConfig = SortConfig<BillSortField>;

// 既定は、公開サイトと同じ「表示順」。議会だよりの採決ページの順に並ぶ。
export const DEFAULT_BILL_SORT: BillSortConfig = {
  field: "display_order",
  order: "asc",
};

// ステータスのソート順（DBのstatus_order generated columnと一致させる）
export const BILL_STATUS_ORDER: Record<BillStatus, number> = {
  enacted: 0,
  rejected: 1,
  in_receiving_house: 2,
  in_originating_house: 3,
  introduced: 4,
  preparing: 5,
};

// House display mapping
export const HOUSE_LABELS: Record<OriginatingHouse, string> = {
  HR: "衆議院",
  HC: "参議院",
};

export const ARTICLE_KIND_LABELS: Record<BillArticleKind, string> = {
  standard: "通常版",
  ai_generated: "AI自動生成版",
};

// ステータスを日本語ラベルに変換する関数
export function getBillStatusLabel(
  status: BillStatus,
  _originatingHouse?: OriginatingHouse | null
): string {
  switch (status) {
    case "preparing":
      return "準備中";
    case "introduced":
      return "提出済み";
    // 町議会版: 国会の「提出院・送付院」を「全員協議会・委員会での審査」「本会議」に読み替える（中山町議会のしおり参照）
    case "in_originating_house":
      return "委員会等で審査中";
    case "in_receiving_house":
      return "本会議審議中";
    case "enacted":
      return "可決";
    case "rejected":
      return "否決";
    default:
      return status;
  }
}
