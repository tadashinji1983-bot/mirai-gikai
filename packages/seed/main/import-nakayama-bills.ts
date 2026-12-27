/**
 * 中山町の議案データ（packages/seed/nakayama/bills-data.ts）を DB に登録する。
 *
 *   DATABASE_URL="postgresql://…" pnpm import-bills            # 全件
 *   DATABASE_URL="postgresql://…" SLUGS=r8-9-gi43,r8-9-gi41 pnpm import-bills   # 指定した議案だけ
 *
 * - 何度実行しても安全（スラッグで上書き）
 * - 新しく登録する議案は「非公開（draft）」。すでにある議案は、公開状態を変えない
 * - 表示中の会期がまだ無いときだけ、いちばん新しい会期を「表示中」にする
 * - 議案の解説文（bill_contents）は、簡単な説明・詳しい説明を別々に判断する
 *     ・まだ無い → 入れる
 *     ・管理画面で直した（content_edited_at がある） → そのまま残す
 *     ・直していない → 新しい内容で上書きし、その議案の確認チェックを外す
 */
import { parseVoteMarks } from "@mirai-gikai/shared/bill-votes/votes";
import {
  decideImportAction,
  hasTextChanged,
} from "@mirai-gikai/shared/import-policy/decide-import-action";
import { createAdminClient } from "@mirai-gikai/supabase";
import { closePgPool } from "@mirai-gikai/supabase/credentials";
import { type BillData, bills, sessions } from "../nakayama/bills-data";

function pickBills(slugsEnv: string | undefined): BillData[] {
  const raw = (slugsEnv ?? "").trim();
  if (raw === "" || raw === "all") return bills;

  const wanted = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const unknown = wanted.filter((s) => !bills.some((b) => b.slug === s));
  if (unknown.length > 0) {
    throw new Error(
      `見つからない議案のスラッグ: ${unknown.join(", ")}\n` +
        `使えるスラッグ: ${bills.map((b) => b.slug).join(", ")}`
    );
  }
  return bills.filter((b) => wanted.includes(b.slug));
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`議案データの不備: ${message}`);
}

function validateVotes(targets: BillData[]) {
  for (const b of targets) {
    if (!b.vote_marks) continue;
    const session = sessions.find((x) => x.slug === b.sessionSlug);
    const count = session?.members?.length ?? 0;
    const marks = parseVoteMarks(b.vote_marks);
    if (marks.length !== count) {
      throw new Error(
        `議案データの不備: ${b.slug} の採決状況が ${marks.length} 人分です（議員は ${count} 人）`
      );
    }
  }
}

function validate(targets: BillData[]) {
  const slugs = new Set<string>();
  for (const b of targets) {
    check(!slugs.has(b.slug), `スラッグが重複しています: ${b.slug}`);
    slugs.add(b.slug);
    check(
      sessions.some((s) => s.slug === b.sessionSlug),
      `${b.slug}: 会期が見つかりません(${b.sessionSlug})`
    );
    check(
      /^\d{4}-\d{2}-\d{2}$/.test(b.submitted_date),
      `${b.slug}: 提出日の形式が違います`
    );
    for (const level of ["normal", "hard"] as const) {
      check(
        b.contents.filter((c) => c.difficulty_level === level).length === 1,
        `${b.slug}: ${level} の解説がちょうど1つ必要です`
      );
    }
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL が設定されていません");
  }
  const targets = pickBills(process.env.SLUGS);
  validate(targets);
  validateVotes(targets);
  const supabase = createAdminClient();

  try {
    // 1. 会期（必要なものだけ）
    const neededSessions = sessions.filter((s) =>
      targets.some((b) => b.sessionSlug === s.slug)
    );
    const { data: sessionRows, error: sessionError } = await supabase
      .from("diet_sessions")
      .upsert(
        neededSessions.map(
        ({ is_active: _ignored, members: _members, speaker: _speaker, ...s }) => ({
          ...s,
          // 未指定の項目は null にして、データの内容どおりに揃える
          source_label: s.source_label ?? null,
          source_published_on: s.source_published_on ?? null,
          visitor_guide: s.visitor_guide ?? null,
        })),
        { onConflict: "slug" }
      )
      .select("id, slug");
    if (sessionError) throw sessionError;
    const sessionIdBySlug = new Map(
      (sessionRows ?? []).map((r) => [r.slug as string, r.id as string])
    );

    // 議員名簿（まだ無い議員だけ追加する。管理画面で直した名簿は変えない）
    for (const sess of neededSessions) {
      const sessionId = sessionIdBySlug.get(sess.slug);
      if (!sessionId || !sess.members) continue;
      const { data: have, error: haveError } = await supabase
        .from("session_members")
        .select("name")
        .eq("diet_session_id", sessionId);
      if (haveError) throw haveError;
      const haveNames = new Set((have ?? []).map((r) => r.name as string));
      const wanted = [
        ...sess.members.map((name) => ({ name, is_speaker: false })),
        ...(sess.speaker ? [{ name: sess.speaker, is_speaker: true }] : []),
      ];
      for (const [index, w] of wanted.entries()) {
        if (haveNames.has(w.name)) continue;
        const { error } = await supabase.from("session_members").insert({
          diet_session_id: sessionId,
          ...w,
          sort_order: (index + 1) * 10,
        });
        if (error) throw error;
      }
    }

    // 表示中の会期がまだ無ければ、いちばん新しい会期を表示中にする
    const { data: activeRows, error: activeError } = await supabase
      .from("diet_sessions")
      .select("id")
      .eq("is_active", true);
    if (activeError) throw activeError;
    if ((activeRows ?? []).length === 0) {
      const latest = [...neededSessions].sort((a, b) =>
        b.start_date.localeCompare(a.start_date)
      )[0];
      const latestId = latest ? sessionIdBySlug.get(latest.slug) : undefined;
      if (latestId) {
        const { error } = await supabase
          .from("diet_sessions")
          .update({ is_active: true })
          .eq("id", latestId);
        if (error) throw error;
      }
    }

    // 2. 議案（新規は draft、既存は公開状態を変えない）
    const { data: existing, error: existingError } = await supabase
      .from("bills")
      .select("id, slug, vote_result")
      .in(
        "slug",
        targets.map((b) => b.slug)
      );
    if (existingError) throw existingError;
    const existingIdBySlug = new Map(
      (existing ?? []).map((r) => [r.slug as string, r.id as string])
    );
    const existingVoteResult = new Map(
      (existing ?? []).map((r) => [
        r.slug as string,
        (r.vote_result as string | null) ?? null,
      ])
    );

    const billIdBySlug = new Map<string, string>();
    for (const b of targets) {
      const fields = {
        name: b.name,
        common_name: b.common_name,
        status: b.status,
        status_note: b.status_note,
        originating_house: "HR" as const,
        submitted_date: `${b.submitted_date}T00:00:00+09:00`,
        diet_session_id: sessionIdBySlug.get(b.sessionSlug) ?? null,
        article_kind: "standard" as const,
        // 議決の結果は、まだ空のときだけ入れる（管理画面で直した内容は変えない）
        ...(b.vote_result && !existingVoteResult.get(b.slug)
          ? { vote_result: b.vote_result }
          : {}),
      };
      const existingId = existingIdBySlug.get(b.slug);
      if (existingId) {
        const { error } = await supabase
          .from("bills")
          .update(fields)
          .eq("id", existingId);
        if (error) throw error;
        billIdBySlug.set(b.slug, existingId);
      } else {
        const { data, error } = await supabase
          .from("bills")
          .insert({
            ...fields,
            slug: b.slug,
            // 表示順は新規のときだけ決める（管理画面で並べ替えた順序を上書きしない）。
            // bills-data.ts の並びが議会だよりの採決ページの順。
            display_order: (bills.indexOf(b) + 1) * 10,
            publish_status: "draft" as const,
            is_featured: false,
            is_review_completed: false,
          })
          .select("id")
          .single();
        if (error) throw error;
        billIdBySlug.set(b.slug, data.id as string);
      }
    }

    // 採決状況（議員ごとの賛否）。まだ1件も無い議案にだけ入れる（管理画面の入力は変えない）
    for (const b of targets) {
      if (!b.vote_marks) continue;
      const billId = billIdBySlug.get(b.slug) as string;
      const sessionId = sessionIdBySlug.get(b.sessionSlug);
      const session = sessions.find((x) => x.slug === b.sessionSlug);
      if (!sessionId || !session?.members) continue;
      const { data: haveVotes, error: haveVotesError } = await supabase
        .from("bill_votes")
        .select("id")
        .eq("bill_id", billId);
      if (haveVotesError) throw haveVotesError;
      if ((haveVotes ?? []).length > 0) continue;

      const { data: memberRows, error: memberError } = await supabase
        .from("session_members")
        .select("id, name")
        .eq("diet_session_id", sessionId);
      if (memberError) throw memberError;
      const idByName = new Map(
        (memberRows ?? []).map((r) => [r.name as string, r.id as string])
      );
      const marks = parseVoteMarks(b.vote_marks);
      const rows = session.members.flatMap((name, i) => {
        const memberId = idByName.get(name);
        return memberId
          ? [{ bill_id: billId, member_id: memberId, vote: marks[i] }]
          : [];
      });
      if (rows.length > 0) {
        const { error } = await supabase.from("bill_votes").insert(rows);
        if (error) throw error;
      }
    }

    // 3. 解説文（簡単／詳しいを別々に判断する）
    //    - まだ無い            → 入れる
    //    - 管理画面で直した     → そのまま残す
    //    - 直していない         → 新しい内容で上書きし、確認チェックを外す
    const billIds = [...billIdBySlug.values()];
    const { data: existingContents, error: existingContentsError } =
      await supabase
        .from("bill_contents")
        .select("bill_id, difficulty_level, title, summary, content, content_edited_at")
        .in("bill_id", billIds);
    if (existingContentsError) throw existingContentsError;
    const existingContent = new Map(
      (existingContents ?? []).map((r) => [
        `${r.bill_id}/${r.difficulty_level}`,
        {
          content_edited_at: (r.content_edited_at as string | null) ?? null,
          title: r.title as string,
          summary: r.summary as string,
          content: r.content as string,
        },
      ])
    );

    const overwrittenSlugs = new Set<string>();
    const keptNotes: string[] = [];
    for (const b of targets) {
      const billId = billIdBySlug.get(b.slug) as string;
      for (const c of b.contents) {
        const have = existingContent.get(`${billId}/${c.difficulty_level}`);
        const text = {
          title: c.title,
          summary: c.summary,
          content: c.content,
        };
        const action = decideImportAction(have);
        // 直していなくても、新しい内容と同じなら何もしない（確認チェックも外さない）
        if (
          action === "overwrite" &&
          have &&
          !hasTextChanged(have, text, ["title", "summary", "content"])
        ) {
          continue;
        }
        if (action === "insert") {
          const { error } = await supabase.from("bill_contents").insert({
            bill_id: billId,
            difficulty_level: c.difficulty_level,
            ...text,
          });
          if (error) throw error;
        } else if (action === "overwrite") {
          const { error } = await supabase
            .from("bill_contents")
            .update({ ...text, content_edited_at: null })
            .eq("bill_id", billId)
            .eq("difficulty_level", c.difficulty_level);
          if (error) throw error;
          overwrittenSlugs.add(b.slug);
        } else {
          keptNotes.push(
            `${b.slug}（${c.difficulty_level === "normal" ? "簡単な説明" : "詳しい説明"}）`
          );
        }
      }
    }

    // 上書きした議案は、まだ人が読んでいないので、確認チェックを外して、公開サイトから外す
    for (const slug of overwrittenSlugs) {
      const { error } = await supabase
        .from("bills")
        .update({ is_review_completed: false, publish_status: "draft" })
        .eq("id", billIdBySlug.get(slug) as string);
      if (error) throw error;
    }

    const created = targets.filter((b) => !existingIdBySlug.has(b.slug));
    console.log(
      `✅ 議案 ${targets.length} 件を登録しました（新規 ${created.length} 件／更新 ${
        targets.length - created.length
      } 件）`
    );
    for (const b of targets) console.log(`   - ${b.slug}: ${b.name}`);
    console.log(
      `   上書きした議案（確認チェックを外しました）: ${
        overwrittenSlugs.size > 0 ? [...overwrittenSlugs].join(", ") : "なし"
      }`
    );
    console.log(
      `   あなたが直したので残した説明文: ${
        keptNotes.length > 0 ? keptNotes.join(", ") : "なし"
      }`
    );
  } finally {
    await closePgPool();
  }
}

main().catch((e) => {
  console.error(`❌ ${e instanceof Error ? e.message : JSON.stringify(e)}`);
  process.exit(1);
});
