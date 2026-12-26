import { getArticleKindLabel } from "@mirai-gikai/shared/session-articles/kinds";
import { withSiteName } from "@mirai-gikai/shared/site-settings/site-name";
import { ChevronRight } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layouts/container";
import { DifficultySelector } from "@/features/bill-difficulty/client/components/difficulty-selector";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { getDietSessionBySlug } from "@/features/diet-sessions/server/loaders/get-diet-session-by-slug";
import {
  issueShareImagePath,
  parseIssueNumber,
} from "@/features/diet-sessions/shared/utils/issue-number";
import { findPublishedArticleBySlug } from "@/features/session-articles/server/repositories/session-article-repository";
import { pickArticleContent } from "@/features/session-articles/shared/utils/pick-article-content";
import { getSiteSettings } from "@/features/site-settings/server/loaders/get-site-settings";
import { env } from "@/lib/env";
import { parseArticleMarkdown } from "@/lib/markdown/article-markdown";
import { routes } from "@/lib/routes";

type Props = {
  params: Promise<{ slug: string; articleSlug: string }>;
};

async function loadArticle(slug: string, articleSlug: string) {
  const session = await getDietSessionBySlug(slug);
  if (!session) return null;
  const article = await findPublishedArticleBySlug(session.id, articleSlug);
  if (!article) return null;
  return { session, article };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, articleSlug } = await params;
  const [found, { site_name: siteName }] = await Promise.all([
    loadArticle(slug, articleSlug),
    getSiteSettings(),
  ]);
  if (!found) return { title: "記事が見つかりません" };

  const { session, article } = found;
  const title = withSiteName(article.title, siteName);
  const description =
    article.summary ?? `${session.name}の議会だより記事です。`;
  // SNS共有画像は、議会だよりの号数入り（号数が分からなければサイト共通の画像）
  const shareImage = new URL(
    issueShareImagePath(parseIssueNumber(session.source_label)) ?? "/ogp.jpg",
    env.webUrl
  ).toString();

  return {
    title,
    description,
    openGraph: { title, description, type: "article", images: [shareImage] },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    },
  };
}

export default async function SessionArticlePage({ params }: Props) {
  const { slug, articleSlug } = await params;
  const [found, level] = await Promise.all([
    loadArticle(slug, articleSlug),
    getDifficultyLevel(),
  ]);

  if (!found) {
    notFound();
  }

  const { session, article } = found;
  const body = await parseArticleMarkdown(pickArticleContent(article, level));

  return (
    <div className="bg-mirai-surface-muted">
      <Container className="flex flex-col gap-6 py-10">
        <header className="flex flex-col gap-2">
          <p className="text-xs text-mirai-text-secondary">
            {session.name}／{getArticleKindLabel(article.kind)}
          </p>
          <h1 className="text-2xl font-bold leading-snug">{article.title}</h1>
          {article.summary && (
            <p className="text-[13px] leading-relaxed text-mirai-text-secondary">
              {article.summary}
            </p>
          )}
        </header>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-mirai-border bg-white px-4 py-3">
          <span className="text-[13px] text-mirai-text-secondary">
            {level === "hard"
              ? "いまは、詳しい説明を表示しています。"
              : "いまは、簡単な説明を表示しています。"}
          </span>
          <DifficultySelector currentLevel={level} />
        </div>

        <article
          className="flex flex-col gap-3 rounded-xl border border-mirai-border bg-white px-4 py-5 text-[15px] leading-relaxed
            [&_h3]:mt-2 [&_h3]:text-base [&_h3]:font-bold
            [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5
            [&_table]:w-full [&_table]:text-sm [&_th]:border [&_th]:border-mirai-border [&_th]:bg-gray-50 [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:border-mirai-border [&_td]:px-2 [&_td]:py-1
            [&_a]:underline"
        >
          {body}
          {article.source_pages && (
            <p className="text-xs text-mirai-text-secondary">
              出典: 議会だより {article.source_pages}
            </p>
          )}
        </article>

        <nav className="flex flex-wrap items-center gap-2 text-[15px]">
          <Link href={routes.home()} className="text-black">
            TOP
          </Link>
          <ChevronRight className="h-5 w-5 text-black" />
          <Link
            href={routes.kokkaiSessionDayori(slug) as Route}
            className="text-black"
          >
            議会だより記事
          </Link>
          <ChevronRight className="h-5 w-5 text-black" />
          <span className="text-black">{article.title}</span>
        </nav>
      </Container>
    </div>
  );
}
