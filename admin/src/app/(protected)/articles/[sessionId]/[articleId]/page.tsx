import type { Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findDietSessionById } from "@/features/diet-sessions/server/repositories/diet-session-repository";
import { formatSessionLabel } from "@/features/diet-sessions/shared/utils/format-session-label";
import { ArticleEditForm } from "@/features/session-articles/client/components/article-edit-form";
import { findArticleById } from "@/features/session-articles/server/repositories/session-article-repository";
import { routes } from "@/lib/routes";

type Props = {
  params: Promise<{ sessionId: string; articleId: string }>;
};

export default async function EditArticlePage({ params }: Props) {
  const { sessionId, articleId } = await params;
  const [session, article] = await Promise.all([
    findDietSessionById(sessionId).catch(() => null),
    findArticleById(articleId).catch(() => null),
  ]);

  if (!session || !article || article.diet_session_id !== sessionId) {
    notFound();
  }

  return (
    <div className="container mx-auto max-w-4xl py-8">
      <Link
        href={routes.articlesOfSession(sessionId) as Route}
        className="text-sm text-blue-600 hover:underline"
      >
        ← 記事一覧に戻る
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-bold">
        記事の編集（{formatSessionLabel(session)}）
      </h1>
      <ArticleEditForm
        dietSessionId={sessionId}
        sessionSlug={session.slug}
        article={article}
        nextSortOrder={article.sort_order}
      />
    </div>
  );
}
