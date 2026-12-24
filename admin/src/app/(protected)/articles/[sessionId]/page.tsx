import { notFound } from "next/navigation";
import { SessionSwitcher } from "@/features/diet-sessions/server/components/session-switcher";
import { loadDietSessions } from "@/features/diet-sessions/server/loaders/load-diet-sessions";
import { findDietSessionById } from "@/features/diet-sessions/server/repositories/diet-session-repository";
import { formatSessionLabel } from "@/features/diet-sessions/shared/utils/format-session-label";
import { ArticleList } from "@/features/session-articles/client/components/article-list";
import { loadSessionArticles } from "@/features/session-articles/server/loaders/load-session-articles";
import { routes } from "@/lib/routes";

type Props = {
  params: Promise<{ sessionId: string }>;
};

export default async function SessionArticlesPage({ params }: Props) {
  const { sessionId } = await params;
  const session = await findDietSessionById(sessionId).catch(() => null);

  if (!session) {
    notFound();
  }

  const [articles, sessions] = await Promise.all([
    loadSessionArticles(sessionId),
    loadDietSessions(),
  ]);

  return (
    <div className="container mx-auto py-8">
      <SessionSwitcher
        sessions={sessions}
        selectedId={sessionId}
        hrefFor={(id) => routes.articlesOfSession(id ?? sessionId)}
      />
      <h1 className="mb-2 text-2xl font-bold">
        議会だより記事の管理（{formatSessionLabel(session)}）
      </h1>
      <p className="mb-8 text-sm text-gray-500">
        公開サイトの「議会だよりの記事」に載る記事です。保存すると、すぐに公開サイトへ反映されます。
      </p>
      <ArticleList
        dietSessionId={sessionId}
        sessionSlug={session.slug}
        articles={articles}
      />
    </div>
  );
}
