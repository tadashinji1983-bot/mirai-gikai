import "server-only";
import type { Database } from "@mirai-gikai/supabase";
import { createAdminClient } from "@mirai-gikai/supabase";
import {
  publishStatusAfterReviewChange,
  REVIEW_REQUIRED_MESSAGE,
} from "@/lib/utils/review-publish";
import type {
  BillInsert,
  BillPublishStatus,
  BillSortConfig,
} from "../../shared/types";

type BillContentInsert =
  Database["public"]["Tables"]["bill_contents"]["Insert"];

export async function findBillsWithDietSessions(
  sortConfig?: BillSortConfig,
  dietSessionId?: string | null
) {
  const supabase = createAdminClient();
  const field = sortConfig?.field ?? "created_at";
  const ascending = (sortConfig?.order ?? "desc") === "asc";

  const orderOptions: { ascending: boolean; nullsFirst?: boolean } = {
    ascending,
  };

  if (field === "submitted_date") {
    orderOptions.nullsFirst = false;
  }

  let query = supabase.from("bills").select("*, diet_sessions(name)");
  if (dietSessionId) {
    query = query.eq("diet_session_id", dietSessionId);
  }
  const { data, error } = await query
    .order(field, orderOptions)
    // 同じ値のときは、手動で決めた表示順 → 作成日の順にして、並びを固定する
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch bills: ${error.message}`);
  }
  return data;
}

/**
 * 管理画面で文章を書き換えたことがある議案のIDを返す
 * （やさしい版・詳しい版のどちらかに、書き換えの記録がある議案）。
 */
export async function findEditedBillIds(billIds: string[]): Promise<string[]> {
  if (billIds.length === 0) return [];
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_contents")
    .select("bill_id")
    .in("bill_id", billIds)
    .not("content_edited_at", "is", null);

  if (error) {
    throw new Error(`Failed to fetch edited bill contents: ${error.message}`);
  }
  return (data ?? []).map((row) => row.bill_id as string);
}

export async function updateBillIsReviewCompleted(
  billId: string,
  isReviewCompleted: boolean
) {
  const supabase = createAdminClient();
  const { data: current, error: findError } = await supabase
    .from("bills")
    .select("publish_status")
    .eq("id", billId)
    .single();
  if (findError) {
    throw new Error(
      `Failed to update bill is_review_completed: ${findError.message}`
    );
  }
  // 確認のチェックと、公開を結びつける
  const { error } = await supabase
    .from("bills")
    .update({
      is_review_completed: isReviewCompleted,
      publish_status: publishStatusAfterReviewChange(
        current.publish_status,
        isReviewCompleted
      ),
    })
    .eq("id", billId);

  if (error) {
    throw new Error(
      `Failed to update bill is_review_completed: ${error.message}`
    );
  }
}

export async function findBillById(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .select("*")
    .eq("id", billId)
    .single();

  if (error) {
    throw new Error(`Failed to fetch bill: ${error.message}`);
  }
  return data;
}

export async function createBill(insertData: BillInsert) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bills")
    .insert(insertData)
    .select("id")
    .single();

  if (error) {
    throw new Error(`Failed to create bill: ${error.message}`);
  }
  return data;
}

export async function deleteBillById(id: string) {
  const supabase = createAdminClient();
  const { error } = await supabase.from("bills").delete().eq("id", id);

  if (error) {
    throw new Error(`Failed to delete bill: ${error.message}`);
  }
}

export async function updateBillPublishStatus(
  billId: string,
  publishStatus: BillPublishStatus
) {
  const supabase = createAdminClient();
  if (publishStatus === "published") {
    const { data, error: findError } = await supabase
      .from("bills")
      .select("is_review_completed")
      .eq("id", billId)
      .single();
    if (findError) {
      throw new Error(
        `Failed to update bill publish status: ${findError.message}`
      );
    }
    if (!data.is_review_completed) throw new Error(REVIEW_REQUIRED_MESSAGE);
  }
  const { error } = await supabase
    .from("bills")
    .update({ publish_status: publishStatus })
    .eq("id", billId);

  if (error) {
    throw new Error(`Failed to update bill publish status: ${error.message}`);
  }
}

export async function updateBillIsFeatured(
  billId: string,
  isFeatured: boolean
) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("bills")
    .update({ is_featured: isFeatured })
    .eq("id", billId);

  if (error) {
    throw new Error(`Failed to update bill is_featured: ${error.message}`);
  }
}

export async function findBillContentsByBillId(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bill_contents")
    .select("*")
    .eq("bill_id", billId);

  if (error) {
    throw new Error(`Failed to fetch bill contents: ${error.message}`);
  }
  return data;
}

export async function createBillContents(contents: BillContentInsert[]) {
  const supabase = createAdminClient();
  const { error } = await supabase.from("bill_contents").insert(contents);

  if (error) {
    throw new Error(`Failed to create bill contents: ${error.message}`);
  }
}

export async function findPreviewToken(billId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("preview_tokens")
    .select("token, expires_at")
    .eq("bill_id", billId)
    .single();

  if (error || !data) {
    return null;
  }
  return data;
}

export async function createPreviewToken(params: {
  billId: string;
  token: string;
  expiresAt: string;
  createdBy: string;
}) {
  const supabase = createAdminClient();
  const { error } = await supabase.from("preview_tokens").insert({
    bill_id: params.billId,
    token: params.token,
    expires_at: params.expiresAt,
    created_by: params.createdBy,
  });

  if (error) {
    throw new Error(`Failed to insert preview token: ${error.message}`);
  }
}

export async function deletePreviewTokenByBillId(billId: string) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("preview_tokens")
    .delete()
    .eq("bill_id", billId);

  if (error) {
    throw new Error(`Failed to delete preview token: ${error.message}`);
  }
}

export async function findPreviewTokenForValidation(
  billId: string,
  token: string
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("preview_tokens")
    .select("expires_at")
    .eq("bill_id", billId)
    .eq("token", token)
    .single();

  if (error || !data) {
    return null;
  }
  return data;
}

/** 同じ会期の議案を、表示順（小さい順）で返す。並べ替え用。 */
export async function findBillIdsInSessionOrder(
  dietSessionId: string | null
): Promise<string[]> {
  const supabase = createAdminClient();
  let query = supabase.from("bills").select("id");
  query = dietSessionId
    ? query.eq("diet_session_id", dietSessionId)
    : query.is("diet_session_id", null);
  const { data, error } = await query
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    throw new Error(`Failed to fetch bill order: ${error.message}`);
  }
  return (data ?? []).map((r) => r.id as string);
}

export async function updateBillDisplayOrder(
  billId: string,
  displayOrder: number
) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("bills")
    .update({ display_order: displayOrder })
    .eq("id", billId);
  if (error) {
    throw new Error(`Failed to update bill display_order: ${error.message}`);
  }
}
