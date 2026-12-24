import "server-only";

import { hasTextChanged } from "@mirai-gikai/shared/import-policy/decide-import-action";
import { createAdminClient } from "@mirai-gikai/supabase";
import type { ArticlePublishStatus, SessionArticle } from "../../shared/types";

type ArticleFields = {
  publish_status: ArticlePublishStatus;
  is_featured: boolean;
  kind: string;
  title: string;
  summary: string | null;
  content: string;
  simple_content: string | null;
  source_pages: string | null;
  sort_order: number;
  is_review_completed: boolean;
};

/** 直したかどうかを見る、文章の項目 */
const TEXT_KEYS = [
  "kind",
  "title",
  "summary",
  "content",
  "simple_content",
  "source_pages",
] as const;

export async function findArticlesByDietSessionId(
  dietSessionId: string
): Promise<SessionArticle[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("session_articles")
    .select("*")
    .eq("diet_session_id", dietSessionId)
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error(`記事の取得に失敗しました: ${error.message}`);
  }
  return (data ?? []) as SessionArticle[];
}

export async function findArticleById(
  id: string
): Promise<SessionArticle | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("session_articles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`記事の取得に失敗しました: ${error.message}`);
  }
  return (data as SessionArticle | null) ?? null;
}

export async function createArticleRecord(
  dietSessionId: string,
  slug: string,
  fields: ArticleFields
) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("session_articles")
    .insert({ diet_session_id: dietSessionId, slug, ...fields });

  if (error) {
    throw new Error(`記事の作成に失敗しました: ${error.message}`);
  }
}

export async function updateArticleRecord(id: string, fields: ArticleFields) {
  const supabase = createAdminClient();

  // 文章が変わったときだけ「直した日時」を記録する（保存しただけでは記録しない）。
  // 記録があると、議会だよりの取り込みで上書きされない。
  const { data: current, error: currentError } = await supabase
    .from("session_articles")
    .select("kind, title, summary, content, simple_content, source_pages")
    .eq("id", id)
    .single();
  if (currentError) {
    throw new Error(`記事の更新に失敗しました: ${currentError.message}`);
  }
  const now = new Date().toISOString();
  const edited = hasTextChanged(current, fields, TEXT_KEYS);

  const { error } = await supabase
    .from("session_articles")
    .update({
      ...fields,
      ...(edited ? { content_edited_at: now } : {}),
      updated_at: now,
    })
    .eq("id", id);

  if (error) {
    throw new Error(`記事の更新に失敗しました: ${error.message}`);
  }
}

export async function deleteArticleRecord(id: string) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("session_articles")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(`記事の削除に失敗しました: ${error.message}`);
  }
}

/** 公開状態（下書き／公開中）だけを変える */
export async function updateArticlePublishStatus(
  id: string,
  publishStatus: ArticlePublishStatus
) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("session_articles")
    .update({
      publish_status: publishStatus,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    throw new Error(`公開状態の更新に失敗しました: ${error.message}`);
  }
}

/** 「注目」だけを変える */
export async function updateArticleIsFeatured(id: string, isFeatured: boolean) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("session_articles")
    .update({ is_featured: isFeatured, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    throw new Error(`注目の更新に失敗しました: ${error.message}`);
  }
}

/** 「内容を確認しました」だけを変える */
export async function updateArticleIsReviewCompleted(
  id: string,
  isReviewCompleted: boolean
) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("session_articles")
    .update({
      is_review_completed: isReviewCompleted,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    throw new Error(`確認済みの更新に失敗しました: ${error.message}`);
  }
}

/** 会期の記事を、並び順（小さい順）に並べた ID の一覧で返す。並べ替え用。 */
export async function findArticleIdsInOrder(
  dietSessionId: string
): Promise<string[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("session_articles")
    .select("id")
    .eq("diet_session_id", dietSessionId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`記事の並び順の取得に失敗しました: ${error.message}`);
  }
  return (data ?? []).map((r) => r.id as string);
}

export async function updateArticleSortOrder(id: string, sortOrder: number) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("session_articles")
    .update({ sort_order: sortOrder })
    .eq("id", id);

  if (error) {
    throw new Error(`記事の並び順の更新に失敗しました: ${error.message}`);
  }
}
