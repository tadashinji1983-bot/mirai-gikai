import type { DifficultyLevelEnum } from "@/features/bill-difficulty/shared/types";
import { parseArticleMarkdown } from "@/lib/markdown/article-markdown";
import type { SessionArticle } from "../../shared/types";
import { articleAnchorId } from "../../shared/utils/article-anchor";
import { groupArticlesByKind } from "../../shared/utils/article-kind";
import { pickArticleContent } from "../../shared/utils/pick-article-content";

type SessionArticleListProps = {
  articles: SessionArticle[];
  /** 「ふつう」= かんたん表示、「難しい」= 詳しい表示 */
  level: DifficultyLevelEnum;
};

/**
 * 議会だより記事の一覧。種類ごとに見出しをつけ、記事は押すと開く。
 * （開閉は、ブラウザ標準の details を使う）
 */
export async function SessionArticleList({
  articles,
  level,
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
          <div className="flex flex-col gap-3">
            {group.articles.map((article) => (
              <ArticleItem key={article.id} article={article} level={level} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

async function ArticleItem({
  article,
  level,
}: {
  article: SessionArticle;
  level: DifficultyLevelEnum;
}) {
  const body = await parseArticleMarkdown(pickArticleContent(article, level));

  return (
    <details
      id={articleAnchorId(article.slug)}
      className="group scroll-mt-20 rounded-xl border border-mirai-border bg-white"
    >
      <summary className="flex cursor-pointer list-none flex-col gap-1 px-4 py-4">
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
      </summary>
      <div
        className="flex flex-col gap-3 border-t border-mirai-border px-4 py-4 text-[15px] leading-relaxed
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
      </div>
    </details>
  );
}
