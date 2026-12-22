import Link from "next/link";
import { notFound } from "next/navigation";
import { loadDietSessions } from "@/features/diet-sessions/server/loaders/load-diet-sessions";
import { findDietSessionById } from "@/features/diet-sessions/server/repositories/diet-session-repository";
import { formatSessionLabel } from "@/features/diet-sessions/shared/utils/format-session-label";
import { ArticleManager } from "@/features/session-articles/client/components/article-manager";
import { loadSessionArticles } from "@/features/session-articles/server/loaders/load-session-articles";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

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
      {sessions.length > 1 && (
        <nav className="mb-6 flex flex-wrap gap-2" aria-label="会期の切り替え">
          {sessions.map((s) => (
            <Link
              key={s.id}
              href={routes.articlesOfSession(s.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm",
                s.id === sessionId
                  ? "border-blue-600 bg-blue-50 font-semibold text-blue-600"
                  : "text-gray-600 hover:bg-gray-50"
              )}
            >
              {formatSessionLabel(s)}
            </Link>
          ))}
        </nav>
      )}
      <h1 className="mb-2 text-2xl font-bold">
        議会だより記事の管理（{formatSessionLabel(session)}）
      </h1>
      <p className="mb-8 text-sm text-gray-500">
        公開サイトの「議会だよりの記事」に載る記事です。保存すると、すぐに公開サイトへ反映されます。
      </p>
      <ArticleManager dietSessionId={sessionId} articles={articles} />
    </div>
  );
}
