import "server-only";

import { createAdminClient } from "@mirai-gikai/supabase";
import type { SessionArticle } from "../../shared/types";

type ArticleFields = {
  kind: string;
  title: string;
  summary: string | null;
  content: string;
  source_pages: string | null;
  sort_order: number;
};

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
  const { error } = await supabase
    .from("session_articles")
    .update({ ...fields, updated_at: new Date().toISOString() })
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
