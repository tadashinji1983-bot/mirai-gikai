/**
 * 中山町の議会だより記事（packages/seed/nakayama/articles-data.ts）を DB に登録する。
 *
 *   DATABASE_URL="postgresql://…" pnpm import-articles
 *
 * - 何度実行しても安全。すでにある記事（スラッグが同じもの）には触らない
 *   （管理画面で直した記事や、管理画面で追加・削除した記事は、そのまま残る）
 * - まだ無い記事だけを追加する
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
        .select("slug")
        .eq("diet_session_id", session.id);
      if (existingError) throw existingError;
      const existingSlugs = new Set((existing ?? []).map((r) => r.slug));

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

      console.log(`✅ ${sessionSlug}: 記事 ${rows.length} 件を追加しました（すでにある ${existingSlugs.size} 件はそのまま）`);
    }
  } finally {
    await closePgPool();
  }
}

main().catch((e) => {
  console.error("❌ 失敗しました:", e);
  process.exit(1);
});
