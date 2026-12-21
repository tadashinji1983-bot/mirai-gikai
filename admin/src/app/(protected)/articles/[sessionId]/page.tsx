import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findDietSessionById } from "@/features/diet-sessions/server/repositories/diet-session-repository";
import { ArticleManager } from "@/features/session-articles/client/components/article-manager";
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

  const articles = await loadSessionArticles(sessionId);

  return (
    <div className="container mx-auto py-8">
      <Link
        href={routes.dietSessions()}
        className="mb-4 inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        会期管理にもどる
      </Link>
      <h1 className="mb-2 text-2xl font-bold">
        議会だより記事の管理（{session.name}）
      </h1>
      <p className="mb-8 text-sm text-gray-500">
        公開サイトの「議会だよりの記事」に載る記事です。保存すると、すぐに公開サイトへ反映されます。
      </p>
      <ArticleManager dietSessionId={sessionId} articles={articles} />
    </div>
  );
}
