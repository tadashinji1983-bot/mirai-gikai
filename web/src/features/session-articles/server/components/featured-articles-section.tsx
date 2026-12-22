import { ChevronRight, Star } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { routes } from "@/lib/routes";
import type { SessionArticle } from "../../shared/types";
import { articleAnchorId } from "../../shared/utils/article-anchor";

type FeaturedArticlesSectionProps = {
  sessionSlug: string;
  articles: SessionArticle[];
};

/** トップに出す「注目の記事」。押すと、記事ページの該当の記事へ移動する。 */
export function FeaturedArticlesSection({
  sessionSlug,
  articles,
}: FeaturedArticlesSectionProps) {
  if (articles.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-xl font-bold text-mirai-text">
        <Star className="h-5 w-5 fill-yellow-400 text-yellow-500" aria-hidden />
        注目の記事
      </h2>
      <ul className="flex flex-col gap-2">
        {articles.map((article) => (
          <li key={article.id}>
            <Link
              href={
                `${routes.kokkaiSessionDayori(sessionSlug)}#${articleAnchorId(article.slug)}` as Route
              }
              className="flex items-center gap-3 rounded-xl border border-mirai-border bg-white px-4 py-3 hover:opacity-80"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-bold leading-snug text-mirai-text">
                  {article.title}
                </span>
                {article.summary && (
                  <span className="text-xs text-mirai-text-secondary">
                    {article.summary}
                  </span>
                )}
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
