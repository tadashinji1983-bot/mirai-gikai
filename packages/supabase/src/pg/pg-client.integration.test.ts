/**
 * 実際の PostgreSQL（設計図を流し済み）に対する結合テスト。
 * DATABASE_URL が無いときは丸ごと skip する。
 *   DATABASE_URL=postgresql://... pnpm --filter @mirai-gikai/supabase test
 */
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPgClient } from "./client";

const url = process.env.DATABASE_URL;

describe.skipIf(!url)("PgClient（実DB）", () => {
  let pool: Pool;
  // biome-ignore lint/suspicious/noExplicitAny: テストでは結果の型を問わない
  let db: any;
  const tag = `pgtest-${Date.now()}`;
  const ids: Record<string, string> = {};

  beforeAll(async () => {
    pool = new Pool({ connectionString: url, options: "-c timezone=UTC" });
    db = createPgClient(pool);
  });

  afterAll(async () => {
    await pool.query("delete from public.bills where name like $1", [`${tag}%`]);
    await pool.query("delete from public.tags where label like $1", [`${tag}%`]);
    await pool.query("delete from public.diet_sessions where name like $1", [
      `${tag}%`,
    ]);
    await pool.end();
  });

  it("insert → select().single() で挿入した行が返る（日時はISO文字列）", async () => {
    const { data, error } = await db
      .from("bills")
      .insert({
        name: `${tag}-A`,
        originating_house: "HR",
        status: "introduced",
        publish_status: "published",
        published_at: "2025-01-01T00:00:00Z",
      })
      .select()
      .single();
    expect(error).toBeNull();
    expect(data.name).toBe(`${tag}-A`);
    expect(data.status).toBe("introduced");
    expect(data.published_at).toBe("2025-01-01T00:00:00+00:00");
    expect(typeof data.id).toBe("string");
    ids.a = data.id;
  });

  it("複数行の insert と、フィルタ・並び替え・件数", async () => {
    const { data, error } = await db
      .from("bills")
      .insert([
        { name: `${tag}-B`, originating_house: "HC", status: "enacted", publish_status: "published", published_at: "2025-02-01T00:00:00Z", slug: `${tag}-b` },
        { name: `${tag}-C`, originating_house: "HR", status: "rejected", publish_status: "draft", published_at: "2025-03-01T00:00:00Z" },
      ])
      .select("id, name");
    expect(error).toBeNull();
    expect(data).toHaveLength(2);
    ids.b = data[0].id;
    ids.c = data[1].id;

    const res = await db
      .from("bills")
      .select("id, name, status", { count: "exact" })
      .like("name", `${tag}%`)
      .eq("publish_status", "published")
      .order("published_at", { ascending: false });
    expect(res.error).toBeNull();
    expect(res.data.map((r: { name: string }) => r.name)).toEqual([
      `${tag}-B`,
      `${tag}-A`,
    ]);
    expect(res.count).toBe(2);

    const head = await db
      .from("bills")
      .select("*", { count: "exact", head: true })
      .like("name", `${tag}%`);
    expect(head.data).toBeNull();
    expect(head.count).toBe(3);

    const ranged = await db
      .from("bills")
      .select("name")
      .like("name", `${tag}%`)
      .order("name")
      .range(1, 1);
    expect(ranged.data).toEqual([{ name: `${tag}-B` }]);
  });

  it("in / is null / not is null / neq / gte / lt / ilike / or が使える", async () => {
    const inRes = await db.from("bills").select("name").in("id", [ids.a, ids.b]).order("name");
    expect(inRes.data).toHaveLength(2);

    const isNull = await db.from("bills").select("name").like("name", `${tag}%`).is("slug", null).order("name");
    expect(isNull.data.map((r: { name: string }) => r.name)).toEqual([`${tag}-A`, `${tag}-C`]);

    const notNull = await db.from("bills").select("name").like("name", `${tag}%`).not("slug", "is", null);
    expect(notNull.data).toEqual([{ name: `${tag}-B` }]);

    const neq = await db.from("bills").select("name").like("name", `${tag}%`).neq("status", "introduced").gte("published_at", "2025-02-15T00:00:00Z");
    expect(neq.data).toEqual([{ name: `${tag}-C` }]);

    const ilike = await db.from("bills").select("name").ilike("name", `%${tag.toUpperCase()}-a%`);
    expect(ilike.data).toEqual([{ name: `${tag}-A` }]);

    const or = await db
      .from("bills")
      .select("name")
      .like("name", `${tag}%`)
      .or(`status.eq.enacted,and(status.eq.rejected,publish_status.eq.draft)`)
      .order("name");
    expect(or.data.map((r: { name: string }) => r.name)).toEqual([`${tag}-B`, `${tag}-C`]);

    const orCursor = await db
      .from("bills")
      .select("name")
      .like("name", `${tag}%`)
      .or(`published_at.lt."2025-02-01T00:00:00+00:00",and(published_at.eq."2025-02-01T00:00:00+00:00",id.lt."${ids.b}")`);
    expect(orCursor.data).toEqual([{ name: `${tag}-A` }]);
  });

  it("single / maybeSingle のエラー（PGRST116）", async () => {
    const none = await db.from("bills").select("id").eq("name", "存在しない").single();
    expect(none.data).toBeNull();
    expect(none.error.code).toBe("PGRST116");

    const maybe = await db.from("bills").select("id").eq("name", "存在しない").maybeSingle();
    expect(maybe.error).toBeNull();
    expect(maybe.data).toBeNull();

    const many = await db.from("bills").select("id").like("name", `${tag}%`).maybeSingle();
    expect(many.error.code).toBe("PGRST116");
  });

  it("update（eq 条件）と returning、delete", async () => {
    const up = await db
      .from("bills")
      .update({ status: "in_receiving_house", status_note: "更新" })
      .eq("id", ids.c)
      .select("id, status, status_note")
      .single();
    expect(up.error).toBeNull();
    expect(up.data).toEqual({ id: ids.c, status: "in_receiving_house", status_note: "更新" });

    const upNull = await db.from("bills").update({ status_note: null }).eq("id", ids.c);
    expect(upNull.error).toBeNull();
    expect(upNull.data).toBeNull();
    const after = await db.from("bills").select("status_note").eq("id", ids.c).single();
    expect(after.data.status_note).toBeNull();

    const del = await db.from("bills").delete().eq("id", ids.c).select("id");
    expect(del.data).toEqual([{ id: ids.c }]);
    const gone = await db.from("bills").select("id").eq("id", ids.c);
    expect(gone.data).toEqual([]);
  });

  it("埋め込み: 一対多・多対一・!inner・別名・パス付きフィルタ", async () => {
    const seeded = await db.from("bill_contents").insert([
      { bill_id: ids.a, difficulty_level: "normal", title: "t-normal", summary: "s", content: "c" },
      { bill_id: ids.a, difficulty_level: "hard", title: "t-hard", summary: "s", content: "c" },
      { bill_id: ids.b, difficulty_level: "hard", title: "t-hard-b", summary: "s", content: "c" },
    ]);
    expect(seeded.error).toBeNull();

    // 一対多（配列）
    const many = await db
      .from("bills")
      .select("id, bill_contents(title, difficulty_level)")
      .eq("id", ids.a)
      .single();
    expect(many.data.bill_contents).toHaveLength(2);

    // !inner + 埋め込み側のフィルタ（親も絞られる）
    const inner = await db
      .from("bills")
      .select("name, bill_contents!inner(title)")
      .like("name", `${tag}%`)
      .eq("bill_contents.difficulty_level", "normal");
    expect(inner.data).toEqual([
      { name: `${tag}-A`, bill_contents: [{ title: "t-normal" }] },
    ]);

    // 通常の埋め込み + フィルタ（親は絞られず、埋め込みだけ絞られる）
    const left = await db
      .from("bills")
      .select("name, bill_contents(title)")
      .like("name", `${tag}%`)
      .eq("bill_contents.difficulty_level", "normal")
      .order("name");
    expect(left.data).toEqual([
      { name: `${tag}-A`, bill_contents: [{ title: "t-normal" }] },
      { name: `${tag}-B`, bill_contents: [] },
    ]);

    // 多対一（オブジェクト）と別名
    const one = await db
      .from("bill_contents")
      .select("title, bill:bills!inner(id, name)")
      .eq("title", "t-hard-b")
      .single();
    expect(one.data).toEqual({ title: "t-hard-b", bill: { id: ids.b, name: `${tag}-B` } });

    // タグ（中間テーブル経由の多対一）
    const tagRes = await db.from("tags").insert({ label: `${tag}-tag` }).select("id").single();
    await db.from("bills_tags").insert({ bill_id: ids.a, tag_id: tagRes.data.id });
    const tags = await db.from("bills_tags").select("tags(id, label)").eq("bill_id", ids.a);
    expect(tags.data).toEqual([{ tags: { id: tagRes.data.id, label: `${tag}-tag` } }]);

    // 二重の入れ子（bills.bill_contents）
    const nested = await db
      .from("bills_tags")
      .select("bill_id, bills!inner(name, bill_contents!inner(title))")
      .eq("bills.publish_status", "published")
      .eq("bills.bill_contents.difficulty_level", "hard")
      .eq("bill_id", ids.a);
    expect(nested.data).toEqual([
      { bill_id: ids.a, bills: { name: `${tag}-A`, bill_contents: [{ title: "t-hard" }] } },
    ]);

    // 埋め込みの並び替え
    const ordered = await db
      .from("bills")
      .select("id, bill_contents(title)")
      .eq("id", ids.a)
      .order("title", { referencedTable: "bill_contents", ascending: false })
      .single();
    expect(ordered.data.bill_contents.map((c: { title: string }) => c.title)).toEqual(["t-normal", "t-hard"]);
  });

  it("件数だけの !inner（count + head）", async () => {
    const res = await db
      .from("bills")
      .select("*, bill_contents!inner(difficulty_level)", { count: "exact", head: true })
      .like("name", `${tag}%`)
      .eq("bill_contents.difficulty_level", "hard");
    expect(res.count).toBe(2);
  });

  it("upsert（onConflict と ignoreDuplicates）と一意制約違反（23505）", async () => {
    const first = await db
      .from("diet_sessions")
      .upsert({ name: `${tag}-session`, start_date: "2025-01-01", end_date: "2025-06-01", slug: `${tag}-s` }, { onConflict: "slug" })
      .select("id, name")
      .single();
    expect(first.error).toBeNull();

    const second = await db
      .from("diet_sessions")
      .upsert({ name: `${tag}-session-renamed`, start_date: "2025-01-01", end_date: "2025-06-01", slug: `${tag}-s` }, { onConflict: "slug" })
      .select("id, name")
      .single();
    expect(second.data.id).toBe(first.data.id);
    expect(second.data.name).toBe(`${tag}-session-renamed`);

    const dup = await db.from("diet_sessions").insert({ name: `${tag}-dup`, start_date: "2025-01-01", end_date: "2025-06-01", slug: `${tag}-s` });
    expect(dup.error.code).toBe("23505");
  });

  it("RPC: スカラー・テーブル返し・void・配列引数", async () => {
    const sum = await db.rpc("sum_chat_usage_cost", {
      from_iso: "2020-01-01T00:00:00Z",
      to_iso: "2030-01-01T00:00:00Z",
    });
    expect(sum.error).toBeNull();
    expect(Number(sum.data)).toBeGreaterThanOrEqual(0);

    const counts = await db.rpc("count_sessions_by_config_ids", {
      p_config_ids: ["00000000-0000-0000-0000-000000000000"],
    });
    expect(counts.error).toBeNull();
    expect(counts.data).toEqual([]);

    const ok = await db.rpc("increment_api_rate_limit", {
      p_key: `${tag}-k`,
      p_window_start: "2025-01-01T00:00:00Z",
      p_limit: 2,
    });
    expect(ok.data).toBe(true);

    const missing = await db.rpc("no_such_function", {});
    expect(missing.error.code).toBe("PGRST202");
  });

  it("jsonb 列に配列・オブジェクトを書き込める", async () => {
    const { data, error } = await db
      .from("chat_usage_events")
      .insert({ user_id: crypto.randomUUID(), session_id: tag, prompt_name: "p", model: "m", input_tokens: 1, output_tokens: 2, total_tokens: 3, cost_usd: 0.5, metadata: { a: [1, 2], b: { c: "d" } } })
      .select("metadata, cost_usd")
      .single();
    expect(error).toBeNull();
    expect(data.metadata).toEqual({ a: [1, 2], b: { c: "d" } });
    expect(data.cost_usd).toBe(0.5);
    await pool.query("delete from public.chat_usage_events where session_id = $1", [tag]);
  });
});

describe.skipIf(!url)("PgClient storage（実DB）", () => {
  it("アップロード → 重複はエラー → upsert → 公開URL → 削除", async () => {
    const pool = new Pool({ connectionString: url });
    // biome-ignore lint/suspicious/noExplicitAny: テストでは型を問わない
    const client: any = createPgClient(pool);
    const name = `pgtest-${Date.now()}.png`;
    const bucket = client.storage.from("pgtest-bucket");

    const first = await bucket.upload(name, new Uint8Array([1, 2, 3]), {
      contentType: "image/png",
    });
    expect(first.error).toBeNull();
    expect(first.data.path).toBe(name);

    const dup = await bucket.upload(name, new Uint8Array([9]), {
      contentType: "image/png",
    });
    expect(dup.error?.message).toContain("already exists");

    const up = await bucket.upload(name, new Blob([new Uint8Array([4, 5])]), {
      contentType: "image/png",
      upsert: true,
    });
    expect(up.error).toBeNull();
    const row = await pool.query(
      "select data, content_type from public.file_objects where bucket = 'pgtest-bucket' and name = $1",
      [name]
    );
    expect([...row.rows[0].data]).toEqual([4, 5]);
    expect(row.rows[0].content_type).toBe("image/png");

    expect(bucket.getPublicUrl(name).data.publicUrl).toMatch(
      /\/api\/files\/pgtest-bucket\/pgtest-\d+\.png$/
    );

    const removed = await bucket.remove([name]);
    expect(removed.error).toBeNull();
    const after = await pool.query(
      "select 1 from public.file_objects where bucket = 'pgtest-bucket'"
    );
    expect(after.rows).toHaveLength(0);
    await pool.end();
  });
});

describe.skipIf(!url)("PgClient 一括insert の defaultToNull", () => {
  it("defaultToNull: false なら未指定の列は DEFAULT、既定では NULL になる", async () => {
    const pool = new Pool({ connectionString: url });
    // biome-ignore lint/suspicious/noExplicitAny: テストでは型を問わない
    const db: any = createPgClient(pool);
    const tag = `dtn-${Date.now()}`;
    const { data: bill } = await db
      .from("bills")
      .insert({ name: tag, originating_house: "HR", status: "introduced" })
      .select("id")
      .single();
    const { data: bill2 } = await db
      .from("bills")
      .insert({ name: `${tag}-2`, originating_house: "HR", status: "introduced" })
      .select("id")
      .single();

    // reason_points は NOT NULL default '{}'。1行目だけ指定、2行目は未指定
    const rows = [
      { bill_id: bill.id, type: "for", reason_points: ["a", "b"] },
      { bill_id: bill2.id, type: "against" },
    ];
    const asNull = await db.from("mirai_stances").insert(rows).select("id");
    expect(asNull.error?.code).toBe("23502"); // 既定は NULL → NOT NULL 違反

    const asDefault = await db
      .from("mirai_stances")
      .insert(rows, { defaultToNull: false })
      .select("bill_id, reason_points");
    expect(asDefault.error).toBeNull();
    // 入力順が保たれ、2行目は DEFAULT（空配列）
    expect(asDefault.data).toEqual([
      { bill_id: bill.id, reason_points: ["a", "b"] },
      { bill_id: bill2.id, reason_points: [] },
    ]);

    await pool.query("delete from public.bills where name like $1", [`${tag}%`]);
    await pool.end();
  });
});
