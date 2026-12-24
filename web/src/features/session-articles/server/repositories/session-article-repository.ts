import "server-only";
import { createAdminClient } from "@mirai-gikai/supabase";
import type { SessionArticle } from "../../shared/types";

/** 会期の公開中の記事を、並び順（sort_order）で取得する（下書きは出さない） */
export async function findArticlesByDietSessionId(
  dietSessionId: string
): Promise<SessionArticle[]> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("session_articles")
    .select("*")
    .eq("diet_session_id", dietSessionId)
    .eq("publish_status", "published")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to fetch session articles:", error);
    return [];
  }

  return (data ?? []) as SessionArticle[];
}

/** 会期の公開中の記事を、記事のslugで1件取得する。見つからなければ null */
export async function findPublishedArticleBySlug(
  dietSessionId: string,
  articleSlug: string
): Promise<SessionArticle | null> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("session_articles")
    .select("*")
    .eq("diet_session_id", dietSessionId)
    .eq("slug", articleSlug)
    .eq("publish_status", "published")
    .maybeSingle();

  if (error) {
    console.error("Failed to fetch session article:", error);
    return null;
  }

  return (data as SessionArticle | null) ?? null;
}

/** 会期の公開中の「注目の記事」を、並び順で取得する */
export async function findFeaturedArticlesByDietSessionId(
  dietSessionId: string
): Promise<SessionArticle[]> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("session_articles")
    .select("*")
    .eq("diet_session_id", dietSessionId)
    .eq("publish_status", "published")
    .eq("is_featured", true)
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Failed to fetch featured session articles:", error);
    return [];
  }

  return (data ?? []) as SessionArticle[];
}

/** 会期の公開中の記事の数 */
export async function countArticlesByDietSessionId(
  dietSessionId: string
): Promise<number> {
  const supabase = createAdminClient();

  const { count, error } = await supabase
    .from("session_articles")
    .select("id", { count: "exact", head: true })
    .eq("diet_session_id", dietSessionId)
    .eq("publish_status", "published");

  if (error) {
    console.error("Failed to count session articles:", error);
    return 0;
  }

  return count ?? 0;
}
