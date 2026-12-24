"use client";

import { getArticleKindLabel } from "@mirai-gikai/shared/session-articles/kinds";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  Star,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { env } from "@/lib/env";
import { routes } from "@/lib/routes";
import type { MoveDirection } from "@/lib/utils/move-item";
import {
  deleteSessionArticle,
  moveSessionArticle,
  setSessionArticleFeatured,
  setSessionArticlePublishStatus,
  setSessionArticleReviewCompleted,
} from "../../server/actions/save-session-article";
import type { SessionArticle } from "../../shared/types";

type Props = {
  dietSessionId: string;
  /** 公開ページのURLを作るための、会期のslug */
  sessionSlug: string | null;
  articles: SessionArticle[];
};

/** 記事の一覧。記事のタイトルを選ぶと、その記事の編集ページが開く（議案と同じ操作） */
export function ArticleList({ dietSessionId, sessionSlug, articles }: Props) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleQuickUpdate = async (
    run: () => Promise<{ error?: string }>,
    successMessage: string
  ) => {
    setIsSubmitting(true);
    try {
      const result = await run();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(successMessage);
      router.refresh();
    } catch (error) {
      console.error("Quick update article error:", error);
      toast.error("更新に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMove = (article: SessionArticle, direction: MoveDirection) =>
    handleQuickUpdate(
      () => moveSessionArticle(dietSessionId, article.id, direction),
      "並び順を変えました"
    );

  const handleDelete = async (article: SessionArticle) => {
    setIsSubmitting(true);
    try {
      const result = await deleteSessionArticle(dietSessionId, article.id);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("記事を削除しました");
      router.refresh();
    } catch (error) {
      console.error("Delete session article error:", error);
      toast.error("記事の削除に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Button asChild>
        <Link href={routes.articleNew(dietSessionId) as Route}>記事を追加</Link>
      </Button>

      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">
          記事一覧 ({articles.length}件)
        </h2>
        {articles.length === 0 ? (
          <p className="text-gray-500">記事がありません</p>
        ) : (
          <div className="space-y-2">
            {articles.map((article, index) => (
              <div
                key={article.id}
                className="flex items-center justify-between gap-4 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">
                    {article.is_featured && (
                      <Star
                        className="mr-1 inline h-4 w-4 fill-yellow-400 text-yellow-500"
                        aria-label="注目の記事"
                      />
                    )}
                    <Link
                      href={
                        routes.articleEdit(dietSessionId, article.id) as Route
                      }
                      className="hover:underline"
                    >
                      {article.title}
                    </Link>
                  </div>
                  <div className="text-xs text-gray-500">
                    {getArticleKindLabel(article.kind)}
                    {article.source_pages && ` ／ ${article.source_pages}`}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0"
                    title="1つ上へ"
                    aria-label="1つ上へ"
                    disabled={isSubmitting || index === 0}
                    onClick={() => handleMove(article, "up")}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0"
                    title="1つ下へ"
                    aria-label="1つ下へ"
                    disabled={isSubmitting || index === articles.length - 1}
                    onClick={() => handleMove(article, "down")}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isSubmitting}
                    onClick={() =>
                      handleQuickUpdate(
                        () =>
                          setSessionArticlePublishStatus(
                            dietSessionId,
                            article.id,
                            article.publish_status === "published"
                              ? "draft"
                              : "published"
                          ),
                        article.publish_status === "published"
                          ? "下書きに戻しました"
                          : "公開しました"
                      )
                    }
                    title={
                      article.publish_status === "published"
                        ? "押すと下書きに戻す"
                        : "押すと公開する"
                    }
                    className={
                      article.publish_status === "published"
                        ? "border-green-300 bg-green-50 text-green-800"
                        : "border-gray-300 bg-gray-100 text-gray-700"
                    }
                  >
                    {article.publish_status === "published" ? (
                      <Eye className="mr-1 h-4 w-4" />
                    ) : (
                      <EyeOff className="mr-1 h-4 w-4" />
                    )}
                    {article.publish_status === "published"
                      ? "公開中"
                      : "下書き"}
                  </Button>
                  {article.publish_status === "published" && sessionSlug && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        window.open(
                          `${env.webUrl}/kokkai/${sessionSlug}/dayori/${article.slug}`,
                          "_blank"
                        )
                      }
                    >
                      <ExternalLink className="h-4 w-4" />
                      公開ページ
                    </Button>
                  )}
                  <label
                    className="flex items-center gap-1.5 text-xs text-gray-700"
                    title={
                      article.is_review_completed
                        ? "確認済み（外すと、公開サイトに「確認中」と出ます）"
                        : "内容を確認したらチェック"
                    }
                  >
                    <input
                      type="checkbox"
                      className="h-5 w-5 cursor-pointer"
                      checked={article.is_review_completed}
                      disabled={isSubmitting}
                      onChange={(e) =>
                        handleQuickUpdate(
                          () =>
                            setSessionArticleReviewCompleted(
                              dietSessionId,
                              article.id,
                              e.target.checked
                            ),
                          e.target.checked
                            ? "確認済みにしました"
                            : "確認済みを外しました"
                        )
                      }
                    />
                    確認済み
                  </label>
                  <label
                    className="flex items-center gap-1.5 text-xs text-gray-700"
                    title="管理画面で文章を書き換えると、自動でチェックが付きます（取り込みで上書きされません）"
                  >
                    <input
                      type="checkbox"
                      className="h-5 w-5"
                      checked={Boolean(article.content_edited_at)}
                      readOnly
                      disabled
                    />
                    書き換え済み
                  </label>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isSubmitting}
                    aria-pressed={article.is_featured}
                    onClick={() =>
                      handleQuickUpdate(
                        () =>
                          setSessionArticleFeatured(
                            dietSessionId,
                            article.id,
                            !article.is_featured
                          ),
                        article.is_featured
                          ? "注目を外しました"
                          : "注目にしました"
                      )
                    }
                    title={
                      article.is_featured
                        ? "注目の記事（押すと解除）"
                        : "注目の記事にする（トップに表示）"
                    }
                    className={
                      article.is_featured
                        ? "border-yellow-300 bg-yellow-100 text-yellow-800"
                        : "text-gray-500"
                    }
                  >
                    <Star
                      className={`mr-1 h-4 w-4 ${article.is_featured ? "fill-yellow-400 text-yellow-500" : ""}`}
                    />
                    注目
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isSubmitting}
                        className="border-red-500 text-red-600 hover:bg-red-50"
                      >
                        削除
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          記事を削除しますか？
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          「{article.title}」を削除します。元に戻せません。
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>キャンセル</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(article)}
                        >
                          削除する
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
