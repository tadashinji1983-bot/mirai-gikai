/**
 * 中山町の議会だより記事（packages/seed/nakayama/articles-data.ts）を DB に登録する。
 *
 *   DATABASE_URL="postgresql://…" pnpm import-articles
 *
 * - 何度実行しても安全。すでにある記事（スラッグが同じもの）の本文などには触らない
 *   （管理画面で直した記事や、管理画面で追加・削除した記事は、そのまま残る）
 * - まだ無い記事だけを追加する
 * - すでにある記事は、「簡単な説明」が空のときだけ、データの内容を入れる
 * - 先に議案の登録（pnpm import-bills）で、会期ができている必要がある
 */
import { createAdminClient } from "@mirai-gikai/supabase";
import { closePgPool } from "@mirai-gikai/supabase/credentials";
import { articles } from "../nakayama/articles-data";

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`記事データの不備: ${message}`);
}

function validate() {
  const keys = new Set<string>();
  for (const a of articles) {
    const key = `${a.sessionSlug}/${a.slug}`;
    check(!keys.has(key), `スラッグが重複しています: ${key}`);
    keys.add(key);
    check(a.title.trim() !== "", `${key}: タイトルが空です`);
    check(a.content.trim() !== "", `${key}: 本文が空です`);
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL が設定されていません");
  }
  validate();
  const supabase = createAdminClient();

  try {
    const sessionSlugs = [...new Set(articles.map((a) => a.sessionSlug))];
    for (const sessionSlug of sessionSlugs) {
      const { data: session, error: sessionError } = await supabase
        .from("diet_sessions")
        .select("id")
        .eq("slug", sessionSlug)
        .maybeSingle();
      if (sessionError) throw sessionError;
      if (!session) {
        throw new Error(
          `会期が見つかりません(${sessionSlug})。先に議案の登録（Neon import bills）をしてください`
        );
      }

      const { data: existing, error: existingError } = await supabase
        .from("session_articles")
        .select("slug, simple_content")
        .eq("diet_session_id", session.id);
      if (existingError) throw existingError;
      const existingSlugs = new Set((existing ?? []).map((r) => r.slug));

      // すでにある記事でも、「簡単な説明」がまだ空のものだけ、データの内容を入れる
      // （管理画面で書いた簡単な説明は上書きしない）
      let filled = 0;
      for (const row of existing ?? []) {
        if (row.simple_content?.trim()) continue;
        const data = articles.find(
          (a) => a.sessionSlug === sessionSlug && a.slug === row.slug
        );
        if (!data?.simple_content) continue;
        const { error: updateError } = await supabase
          .from("session_articles")
          .update({ simple_content: data.simple_content })
          .eq("diet_session_id", session.id)
          .eq("slug", row.slug);
        if (updateError) throw updateError;
        filled++;
      }

      const rows = articles
        .filter(
          (a) => a.sessionSlug === sessionSlug && !existingSlugs.has(a.slug)
        )
        .map(({ sessionSlug: _s, ...a }) => ({
          ...a,
          diet_session_id: session.id,
        }));
      if (rows.length > 0) {
        const { error: insertError } = await supabase
          .from("session_articles")
          .insert(rows);
        if (insertError) throw insertError;
      }

      console.log(`✅ ${sessionSlug}: 記事 ${rows.length} 件を追加しました（すでにある ${existingSlugs.size} 件は本文などはそのまま。簡単な説明を ${filled} 件に追加）`);
    }
  } finally {
    await closePgPool();
  }
}

main().catch((e) => {
  console.error("❌ 失敗しました:", e);
  process.exit(1);
});
