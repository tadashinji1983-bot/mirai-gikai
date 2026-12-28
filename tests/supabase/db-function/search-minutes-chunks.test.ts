import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { adminClient } from "../utils";

describe("search_minutes_chunks", () => {
  let documentId: string;

  beforeAll(async () => {
    const { data: doc, error } = await adminClient
      .from("minutes_documents")
      .insert({
        title: "テスト会議録",
        meeting_date: "2025-06-11",
        page_count: 3,
        chunk_count: 3,
      })
      .select()
      .single();
    if (error || !doc)
      throw new Error(`document insert failed: ${error?.message}`);
    documentId = doc.id;

    const { error: chunkError } = await adminClient
      .from("minutes_chunks")
      .insert([
        {
          document_id: documentId,
          chunk_index: 0,
          page: 1,
          speaker: "町長（A君）",
          content: "x軸",
          embedding: [1, 0],
        },
        {
          document_id: documentId,
          chunk_index: 1,
          page: 2,
          speaker: "議長（B君）",
          content: "y軸",
          embedding: [0, 1],
        },
        {
          document_id: documentId,
          chunk_index: 2,
          page: 3,
          speaker: "議員（C君）",
          content: "斜め",
          embedding: [0.6, 0.8],
        },
      ]);
    if (chunkError)
      throw new Error(`chunk insert failed: ${chunkError.message}`);
  });

  afterAll(async () => {
    // 発言は、会議録を消すと一緒に消える
    await adminClient.from("minutes_documents").delete().eq("id", documentId);
  });

  it("質問に近い順に返し、近さと出典の情報がつく", async () => {
    const { data, error } = await adminClient.rpc("search_minutes_chunks", {
      query_embedding: [0.6, 0.8],
      match_count: 2,
    });
    expect(error).toBeNull();
    const mine = (data ?? []).filter((r) => r.document_id === documentId);
    expect(mine[0].content).toBe("斜め");
    expect(mine[0].similarity).toBeCloseTo(1, 5);
    expect(mine[0].title).toBe("テスト会議録");
    expect(mine[0].page).toBe(3);
  });

  it("件数の上限を守る", async () => {
    const { data } = await adminClient.rpc("search_minutes_chunks", {
      query_embedding: [1, 0],
      match_count: 1,
    });
    expect(data).toHaveLength(1);
  });

  it("会議録を消すと、発言も消える", async () => {
    const { data: doc } = await adminClient
      .from("minutes_documents")
      .insert({ title: "消すテスト" })
      .select()
      .single();
    await adminClient.from("minutes_chunks").insert({
      document_id: doc!.id,
      chunk_index: 0,
      page: 1,
      content: "c",
      embedding: [1, 0],
    });
    await adminClient.from("minutes_documents").delete().eq("id", doc!.id);
    const { count } = await adminClient
      .from("minutes_chunks")
      .select("id", { count: "exact", head: true })
      .eq("document_id", doc!.id);
    expect(count).toBe(0);
  });
});
