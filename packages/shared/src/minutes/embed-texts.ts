import { EMBEDDING_DIMENSIONS, toUnitVector } from "./embedding-vector";

const GATEWAY_EMBEDDINGS_URL = "https://ai-gateway.vercel.sh/v1/embeddings";
export const EMBEDDING_MODEL = "openai/text-embedding-3-small";
/** 1回の依頼で数値にする文章の数 */
const BATCH_SIZE = 64;

type FetchLike = typeof fetch;

type EmbeddingResponse = {
  data?: { index: number; embedding: number[] }[];
  error?: { message?: string };
};

/**
 * 文章を、検索用の数値（長さ1にそろえた256個）にする。
 * Vercel AI Gateway（環境変数 AI_GATEWAY_API_KEY）を通して、OpenAI の
 * text-embedding-3-small を使う。
 */
export async function embedTexts(
  texts: readonly string[],
  options: { apiKey?: string; fetchImpl?: FetchLike } = {}
): Promise<number[][]> {
  const apiKey = options.apiKey ?? process.env.AI_GATEWAY_API_KEY;
  if (!apiKey) {
    throw new Error("環境変数 AI_GATEWAY_API_KEY が設定されていません");
  }
  const fetchImpl = options.fetchImpl ?? fetch;
  const results: number[][] = [];

  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    const batch = texts.slice(start, start + BATCH_SIZE);
    const res = await fetchImpl(GATEWAY_EMBEDDINGS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: EMBEDDING_MODEL,
        input: batch,
        dimensions: EMBEDDING_DIMENSIONS,
        encoding_format: "float",
      }),
    });
    const json = (await res.json().catch(() => ({}))) as EmbeddingResponse;
    if (!res.ok || !json.data || json.data.length !== batch.length) {
      throw new Error(
        `埋め込みの作成に失敗しました（${res.status}）${json.error?.message ?? ""}`
      );
    }
    const ordered = [...json.data].sort((a, b) => a.index - b.index);
    // 長さの指定が効かなかった場合も、先頭を使って長さ1に整える
    for (const item of ordered) results.push(toUnitVector(item.embedding));
  }
  return results;
}
