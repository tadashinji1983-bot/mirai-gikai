import { describe, expect, it } from "vitest";
import { embedTexts } from "./embed-texts";

function fakeFetch(dim: number, capture: { bodies: unknown[] }): typeof fetch {
  return (async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    capture.bodies.push(body);
    const data = (body.input as string[]).map((_: string, i: number) => ({
      // 順番をわざと逆にして返す
      index: i,
      embedding: Array.from({ length: dim }, (_, k) => (k === i ? 3 : 0) + 4),
    }));
    return new Response(JSON.stringify({ data: data.reverse() }), {
      status: 200,
    });
  }) as typeof fetch;
}

describe("embedTexts", () => {
  it("キーが無いときはエラー", async () => {
    const saved = process.env.AI_GATEWAY_API_KEY;
    delete process.env.AI_GATEWAY_API_KEY;
    await expect(embedTexts(["a"])).rejects.toThrow("AI_GATEWAY_API_KEY");
    if (saved) process.env.AI_GATEWAY_API_KEY = saved;
  });

  it("長さ1の256個にして、入力の順で返す", async () => {
    const capture = { bodies: [] as unknown[] };
    const out = await embedTexts(["a", "b"], {
      apiKey: "k",
      fetchImpl: fakeFetch(1536, capture),
    });
    expect(out).toHaveLength(2);
    for (const v of out) {
      expect(v).toHaveLength(256);
      expect(Math.hypot(...v)).toBeCloseTo(1, 6);
    }
    // 1つ目は先頭が大きい、2つ目は2番目が大きい
    expect(out[0][0]).toBeGreaterThan(out[0][1]);
    expect(out[1][1]).toBeGreaterThan(out[1][0]);
  });

  it("64件ずつに分けて依頼する", async () => {
    const capture = { bodies: [] as unknown[] };
    const texts = Array.from({ length: 130 }, (_, i) => `t${i}`);
    const out = await embedTexts(texts, {
      apiKey: "k",
      fetchImpl: fakeFetch(256, capture),
    });
    expect(out).toHaveLength(130);
    expect(capture.bodies).toHaveLength(3);
  });

  it("失敗したときはエラー", async () => {
    const f = (async () =>
      new Response(JSON.stringify({ error: { message: "bad" } }), {
        status: 401,
      })) as unknown as typeof fetch;
    await expect(embedTexts(["a"], { apiKey: "k", fetchImpl: f })).rejects.toThrow("401");
  });
});
