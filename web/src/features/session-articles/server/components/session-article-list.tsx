import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { routes } from "@/lib/routes";
import type { SessionArticle } from "../../shared/types";
import { articleAnchorId } from "../../shared/utils/article-anchor";
import { groupArticlesByKind } from "../../shared/utils/article-kind";

type SessionArticleListProps = {
  /** 記事ページへのリンクを作るための、会期のslug */
  sessionSlug: string;
  articles: SessionArticle[];
};

/**
 * 議会だより記事の一覧。種類ごとに見出しをつけ、記事は見出しと要約だけを出す。
 * 記事を選ぶと、その記事の専用ページに移る（議案と同じ操作）。
 */
export function SessionArticleList({
  sessionSlug,
  articles,
}: SessionArticleListProps) {
  const groups = groupArticlesByKind(articles);

  if (groups.length === 0) {
    return (
      <p className="text-sm text-mirai-text-secondary">
        この会期の議会だより記事は、まだ掲載されていません。
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {groups.map((group) => (
        <section key={group.kind} className="flex flex-col gap-4">
          <h2 className="text-xl font-bold text-mirai-text">{group.label}</h2>
          <ul className="flex flex-col gap-3">
            {group.articles.map((article) => (
              <li key={article.id} id={articleAnchorId(article.slug)}>
                <Link
                  href={
                    routes.kokkaiSessionArticle(
                      sessionSlug,
                      article.slug
                    ) as Route
                  }
                  className="flex items-center gap-3 rounded-xl border border-mirai-border bg-white px-4 py-4 hover:opacity-80"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-base font-bold leading-snug text-mirai-text">
                      {article.is_featured && (
                        <span className="mr-2 inline-block rounded-full bg-yellow-100 px-2 py-0.5 align-middle text-xs font-bold text-yellow-800">
                          注目
                        </span>
                      )}
                      {article.title}
                    </span>
                    {article.summary && (
                      <span className="text-[13px] leading-relaxed text-mirai-text-secondary">
                        {article.summary}
                      </span>
                    )}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
