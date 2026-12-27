/**
 * 中山町の議会だより記事（packages/seed/nakayama/articles-data.ts）を DB に登録する。
 *
 *   DATABASE_URL="postgresql://…" pnpm import-articles
 *
 * - 何度実行しても安全
 * - まだ無い記事（スラッグが無いもの）は、追加する
 * - すでにある記事は、1件ごとに判断する
 *   ・管理画面で文章を直した（content_edited_at がある） → そのまま残す
 *   ・直していない → 新しい内容で上書きし、確認チェックを外す
 *   （公開状態・注目・並び順は、どちらの場合も変えない）
 * - 先に議案の登録（pnpm import-bills）で、会期ができている必要がある
 */
import {
  decideImportAction,
  hasTextChanged,
} from "@mirai-gikai/shared/import-policy/decide-import-action";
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
        .select(
          "slug, kind, title, summary, content, simple_content, source_pages, content_edited_at"
        )
        .eq("diet_session_id", session.id);
      if (existingError) throw existingError;
      const existingBySlug = new Map(
        (existing ?? []).map((r) => [
          r.slug as string,
          r as {
            kind: string;
            title: string;
            summary: string | null;
            content: string;
            simple_content: string | null;
            source_pages: string | null;
            content_edited_at: string | null;
          },
        ])
      );

      // すでにある記事: 直していないものだけ、新しい内容で上書きする
      const overwritten: string[] = [];
      const kept: string[] = [];
      for (const data of articles) {
        if (data.sessionSlug !== sessionSlug) continue;
        const have = existingBySlug.get(data.slug);
        const action = decideImportAction(have);
        // 直していなくても、新しい内容と同じなら何もしない（確認チェックも外さない）
        if (
          action === "overwrite" &&
          have &&
          !hasTextChanged(have, data, [
            "kind",
            "title",
            "summary",
            "content",
            "simple_content",
            "source_pages",
          ])
        ) {
          continue;
        }
        if (action === "keep") {
          kept.push(data.slug);
        } else if (action === "overwrite") {
          const { error: updateError } = await supabase
            .from("session_articles")
            .update({
              kind: data.kind,
              title: data.title,
              summary: data.summary ?? null,
              content: data.content,
              simple_content: data.simple_content ?? null,
              source_pages: data.source_pages ?? null,
              content_edited_at: null,
              is_review_completed: false,
              // まだ人が読んでいないので、公開サイトから外す
              publish_status: "draft",
              updated_at: new Date().toISOString(),
            })
            .eq("diet_session_id", session.id)
            .eq("slug", data.slug);
          if (updateError) throw updateError;
          overwritten.push(data.slug);
        }
      }

      const rows = articles
        .filter(
          (a) => a.sessionSlug === sessionSlug && !existingBySlug.has(a.slug)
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

      console.log(
        `✅ ${sessionSlug}: 記事を追加 ${rows.length} 件／上書き ${overwritten.length} 件（確認チェックを外しました）／あなたが直したので残した ${kept.length} 件`
      );
      if (kept.length > 0) console.log(`   残した記事: ${kept.join(", ")}`);
    }
  } finally {
    await closePgPool();
  }
}

main().catch((e) => {
  console.error("❌ 失敗しました:", e);
  process.exit(1);
});
