import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layouts/container";
import { DifficultySelector } from "@/features/bill-difficulty/client/components/difficulty-selector";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { SessionVotesSection } from "@/features/bill-votes/server/components/session-votes-section";
import { getDietSessionBySlug } from "@/features/diet-sessions/server/loaders/get-diet-session-by-slug";
import { formatSessionSourceNote } from "@/features/diet-sessions/shared/utils/session-source-note";
import { SessionArticleList } from "@/features/session-articles/server/components/session-article-list";
import { findArticlesByDietSessionId } from "@/features/session-articles/server/repositories/session-article-repository";
import { routes } from "@/lib/routes";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const session = await getDietSessionBySlug(slug);

  if (!session) {
    return { title: "議会の会期が見つかりません" };
  }

  return {
    title: `${session.name}の議会だより記事 | みらい議会＠中山町`,
    description: `${session.name}の、議会ダイアリー・一般質問・委員会の活動などをまとめています。`,
  };
}

export default async function DietSessionDayoriPage({ params }: Props) {
  const { slug } = await params;
  const session = await getDietSessionBySlug(slug);

  if (!session) {
    notFound();
  }

  const [articles, level] = await Promise.all([
    findArticlesByDietSessionId(session.id),
    getDifficultyLevel(),
  ]);
  const sourceNote = formatSessionSourceNote(session);

  return (
    <div className="bg-mirai-surface-muted">
      <Container className="flex flex-col gap-8 py-10">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">{session.name}の議会だより記事</h1>
          {sourceNote && (
            <p className="text-xs text-mirai-text-secondary">{sourceNote}</p>
          )}
          <p className="text-[13px] leading-relaxed text-mirai-text-secondary">
            議会だよりの記事を、やさしい言葉でまとめています。見出しを押すと、記事が開きます。
          </p>
        </header>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-mirai-border bg-white px-4 py-3">
          <span className="text-[13px] text-mirai-text-secondary">
            {level === "hard"
              ? "いまは、詳しい説明を表示しています。"
              : "いまは、簡単な説明を表示しています。"}
          </span>
          <DifficultySelector currentLevel={level} />
        </div>

        <SessionVotesSection dietSessionId={session.id} level={level} />

        <SessionArticleList articles={articles} level={level} />

        <nav className="flex items-center gap-2 text-[15px]">
          <Link href={routes.home()} className="text-black">
            TOP
          </Link>
          <ChevronRight className="h-5 w-5 text-black" />
          <span className="text-black">議会だより記事</span>
        </nav>
      </Container>
    </div>
  );
}
