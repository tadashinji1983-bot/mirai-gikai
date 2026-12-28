import "server-only";

import type { MinutesHit } from "@mirai-gikai/shared/minutes/format-minutes-context";
import { createAdminClient } from "@mirai-gikai/supabase";

/** 登録済みの会議録の発言があるか */
export async function hasMinutesChunks(): Promise<boolean> {
  const supabase = createAdminClient();
  const { count, error } = await supabase
    .from("minutes_chunks")
    .select("id", { count: "exact", head: true });
  if (error) throw new Error(`Failed to count minutes: ${error.message}`);
  return (count ?? 0) > 0;
}

/** 質問の数値に近い発言を、近い順に探す */
export async function searchMinutesChunks(
  embedding: number[],
  matchCount: number
): Promise<MinutesHit[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("search_minutes_chunks", {
    query_embedding: embedding,
    match_count: matchCount,
  });
  if (error) throw new Error(`Failed to search minutes: ${error.message}`);
  return (data ?? []) as MinutesHit[];
}
