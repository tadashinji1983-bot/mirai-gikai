import type { Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findDietSessionById } from "@/features/diet-sessions/server/repositories/diet-session-repository";
import { formatSessionLabel } from "@/features/diet-sessions/shared/utils/format-session-label";
import { ArticleEditForm } from "@/features/session-articles/client/components/article-edit-form";
import { loadSessionArticles } from "@/features/session-articles/server/loaders/load-session-articles";
import { nextArticleSortOrder } from "@/features/session-articles/shared/utils/article-form";
import { routes } from "@/lib/routes";

type Props = {
  params: Promise<{ sessionId: string }>;
};

export default async function NewArticlePage({ params }: Props) {
  const { sessionId } = await params;
  const session = await findDietSessionById(sessionId).catch(() => null);

  if (!session) {
    notFound();
  }

  const articles = await loadSessionArticles(sessionId);

  return (
    <div className="container mx-auto max-w-4xl py-8">
      <Link
        href={routes.articlesOfSession(sessionId) as Route}
        className="text-sm text-blue-600 hover:underline"
      >
        ← 記事一覧に戻る
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-bold">
        記事を追加（{formatSessionLabel(session)}）
      </h1>
      <ArticleEditForm
        dietSessionId={sessionId}
        sessionSlug={session.slug}
        article={null}
        nextSortOrder={nextArticleSortOrder(articles)}
      />
    </div>
  );
}
