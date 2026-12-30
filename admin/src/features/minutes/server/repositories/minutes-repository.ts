import "server-only";

import { createAdminClient } from "@mirai-gikai/supabase";

export type MinutesDocumentRow = {
  id: string;
  title: string;
  meeting_date: string | null;
  source_url: string | null;
  page_count: number;
  chunk_count: number;
  created_at: string;
};

export async function findAllMinutesDocuments(): Promise<MinutesDocumentRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("minutes_documents")
    .select(
      "id, title, meeting_date, source_url, page_count, chunk_count, created_at"
    )
    .order("meeting_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) {
    throw new Error(`会議録の一覧の取得に失敗しました: ${error.message}`);
  }
  return data ?? [];
}

export async function insertMinutesDocument(input: {
  title: string;
  meeting_date: string | null;
  source_url: string | null;
  page_count: number;
}): Promise<string> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("minutes_documents")
    .insert(input)
    .select("id")
    .single();
  if (error || !data) {
    throw new Error(`会議録の登録に失敗しました: ${error?.message}`);
  }
  return data.id;
}

export async function insertMinutesChunks(
  rows: {
    document_id: string;
    chunk_index: number;
    page: number;
    speaker: string;
    content: string;
    embedding: number[];
  }[]
) {
  const supabase = createAdminClient();
  const { error } = await supabase.from("minutes_chunks").insert(rows);
  if (error) {
    throw new Error(`会議録の発言の保存に失敗しました: ${error.message}`);
  }
}

export async function updateMinutesChunkCount(id: string, count: number) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("minutes_documents")
    .update({ chunk_count: count })
    .eq("id", id);
  if (error) {
    throw new Error(`会議録の更新に失敗しました: ${error.message}`);
  }
}

/** 会議録を消す（発言は、一緒に消える） */
export async function deleteMinutesDocument(id: string) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("minutes_documents")
    .delete()
    .eq("id", id);
  if (error) {
    throw new Error(`会議録の削除に失敗しました: ${error.message}`);
  }
}

/** 同じアドレスから登録済みの会議録があるか */
export async function existsMinutesBySourceUrl(
  sourceUrl: string
): Promise<boolean> {
  const supabase = createAdminClient();
  const { count, error } = await supabase
    .from("minutes_documents")
    .select("id", { count: "exact", head: true })
    .eq("source_url", sourceUrl);
  if (error) {
    throw new Error(`会議録の確認に失敗しました: ${error.message}`);
  }
  return (count ?? 0) > 0;
}

/** 渡したアドレスのうち、すでに登録済みのもの */
export async function findRegisteredSourceUrls(
  urls: string[]
): Promise<Set<string>> {
  if (urls.length === 0) return new Set();
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("minutes_documents")
    .select("source_url")
    .in("source_url", urls);
  if (error) {
    throw new Error(`会議録の確認に失敗しました: ${error.message}`);
  }
  return new Set(
    (data ?? []).map((row) => row.source_url).filter((u): u is string => !!u)
  );
}
