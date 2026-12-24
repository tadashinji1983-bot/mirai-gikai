"use client";

import {
  ARTICLE_KIND_LABELS,
  getArticleKindLabel,
} from "@mirai-gikai/shared/session-articles/kinds";
import { ArrowDown, ArrowUp, Eye, EyeOff, Star } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { MoveDirection } from "@/lib/utils/move-item";
import {
  createSessionArticle,
  deleteSessionArticle,
  moveSessionArticle,
  setSessionArticleFeatured,
  setSessionArticlePublishStatus,
  updateSessionArticle,
} from "../../server/actions/save-session-article";
import type { SessionArticle, SessionArticleInput } from "../../shared/types";

type Props = {
  dietSessionId: string;
  articles: SessionArticle[];
};

const emptyForm = (sortOrder: number): SessionArticleInput => ({
  publish_status: "draft",
  is_featured: false,
  kind: "committee",
  title: "",
  summary: "",
  content: "",
  simple_content: "",
  source_pages: "",
  sort_order: sortOrder,
  is_review_completed: false,
});

const toForm = (a: SessionArticle): SessionArticleInput => ({
  publish_status: a.publish_status,
  is_featured: a.is_featured,
  kind: a.kind,
  title: a.title,
  summary: a.summary ?? "",
  content: a.content,
  simple_content: a.simple_content ?? "",
  source_pages: a.source_pages ?? "",
  sort_order: a.sort_order,
  is_review_completed: a.is_review_completed,
});

export function ArticleManager({ dietSessionId, articles }: Props) {
  const router = useRouter();
  // null = フォームを閉じている / "new" = 新規 / それ以外 = 編集中の記事のID
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SessionArticleInput>(emptyForm(10));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nextSortOrder =
    articles.reduce((max, a) => Math.max(max, a.sort_order), 0) + 10;

  const openNew = () => {
    setForm(emptyForm(nextSortOrder));
    setEditingId("new");
  };

  const openEdit = (article: SessionArticle) => {
    setForm(toForm(article));
    setEditingId(article.id);
  };

  const set = <K extends keyof SessionArticleInput>(
    key: K,
    value: SessionArticleInput[K]
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const result =
        editingId === "new"
          ? await createSessionArticle(dietSessionId, form)
          : await updateSessionArticle(dietSessionId, editingId ?? "", form);

      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(
        editingId === "new" ? "記事を追加しました" : "記事を保存しました"
      );
      setEditingId(null);
      router.refresh();
    } catch (error) {
      console.error("Save session article error:", error);
      toast.error("記事の保存に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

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
      if (editingId === article.id) setEditingId(null);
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
      {editingId === null && <Button onClick={openNew}>記事を追加</Button>}

      {editingId !== null && (
        <section className="space-y-4 rounded-lg border bg-white p-6">
          <h2 className="text-lg font-semibold">
            {editingId === "new" ? "記事を追加" : "記事を編集"}
          </h2>

          <div className="block space-y-1 text-sm">
            <Label htmlFor="art-title" className="font-medium">
              タイトル
            </Label>
            <Input
              id="art-title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="例: 柏倉家住宅保存・利活用特別委員会（9月3日）"
              disabled={isSubmitting}
            />
          </div>

          <Tabs defaultValue="detail">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="simple">簡単な説明</TabsTrigger>
              <TabsTrigger value="detail">詳しい説明（本文）</TabsTrigger>
            </TabsList>
            <TabsContent value="simple" className="space-y-1 text-sm">
              <Label htmlFor="art-simple" className="font-medium">
                簡単な説明
              </Label>
              <Textarea
                id="art-simple"
                value={form.simple_content}
                onChange={(e) => set("simple_content", e.target.value)}
                rows={8}
                disabled={isSubmitting}
                placeholder="やさしい言葉で、短くまとめた説明（空にすると、公開サイトの「かんたん」表示では詳しい説明がそのまま出ます）"
              />
              <span className="block text-xs text-gray-500">
                公開サイトで「かんたん」を選んだ人に表示されます。2〜5文ほどが目安です。
              </span>
            </TabsContent>
            <TabsContent value="detail" className="space-y-1 text-sm">
              <Label htmlFor="art-content" className="font-medium">
                詳しい説明（本文）
              </Label>
              <Textarea
                id="art-content"
                value={form.content}
                onChange={(e) => set("content", e.target.value)}
                rows={16}
                disabled={isSubmitting}
                className="font-mono text-sm"
              />
              <span className="block text-xs text-gray-500">
                書き方: 「### 見出し」「-
                箇条書き」「**太字**」が使えます。写真は載せられません。
              </span>
            </TabsContent>
          </Tabs>

          <label
            className="flex items-start gap-2 rounded-md border bg-white p-3 text-sm"
            htmlFor="art-reviewed"
          >
            <input
              id="art-reviewed"
              type="checkbox"
              className="mt-1"
              checked={form.is_review_completed}
              onChange={(e) => set("is_review_completed", e.target.checked)}
              disabled={isSubmitting}
            />
            <span>
              <span className="font-medium">内容を確認しました</span>
              <span className="block text-xs text-gray-500">
                確認の目印です。議会だよりの取り込みで、この記事が新しい内容に上書きされると、チェックは外れます（文章を直して保存した記事は、上書きされません）。
              </span>
            </span>
          </label>

          <details className="rounded-md border bg-gray-50 p-3 text-sm">
            <summary className="cursor-pointer font-medium">
              公開・種類などの設定
            </summary>
            <div className="mt-3 space-y-4">
              <div className="flex flex-wrap items-center gap-6 rounded-md bg-gray-50 p-3 text-sm">
                <div className="flex items-center gap-2">
                  <Label htmlFor="art-status" className="font-medium">
                    公開状態
                  </Label>
                  <select
                    id="art-status"
                    value={form.publish_status}
                    onChange={(e) =>
                      set(
                        "publish_status",
                        e.target.value === "published" ? "published" : "draft"
                      )
                    }
                    disabled={isSubmitting}
                    className="h-9 rounded-md border bg-white px-3 text-sm"
                  >
                    <option value="draft">
                      下書き（公開サイトに出さない）
                    </option>
                    <option value="published">公開中</option>
                  </select>
                </div>
                <label
                  className="flex items-center gap-2"
                  htmlFor="art-featured"
                >
                  <input
                    id="art-featured"
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => set("is_featured", e.target.checked)}
                    disabled={isSubmitting}
                  />
                  <span className="font-medium">
                    注目の記事にする（トップに表示）
                  </span>
                </label>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1 text-sm">
                  <Label htmlFor="art-kind" className="font-medium">
                    種類
                  </Label>
                  <select
                    id="art-kind"
                    value={form.kind}
                    onChange={(e) => set("kind", e.target.value)}
                    disabled={isSubmitting}
                    className="h-9 w-full rounded-md border bg-white px-3 text-sm"
                  >
                    {ARTICLE_KIND_LABELS.map((k) => (
                      <option key={k.kind} value={k.kind}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 text-sm">
                  <Label htmlFor="art-pages" className="font-medium">
                    出典のページ（任意）
                  </Label>
                  <Input
                    id="art-pages"
                    value={form.source_pages}
                    onChange={(e) => set("source_pages", e.target.value)}
                    placeholder="例: P20〜P21"
                    disabled={isSubmitting}
                  />
                </div>
              </div>
              <div className="space-y-1 text-sm">
                <Label htmlFor="art-summary" className="font-medium">
                  ひとこと要約（任意・一覧に表示）
                </Label>
                <Input
                  id="art-summary"
                  value={form.summary}
                  onChange={(e) => set("summary", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </details>

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={isSubmitting}>
              {isSubmitting ? "保存中..." : "保存"}
            </Button>
            <Button
              variant="outline"
              onClick={() => setEditingId(null)}
              disabled={isSubmitting}
            >
              キャンセル
            </Button>
          </div>
        </section>
      )}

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
                    {article.title}
                  </div>
                  <div className="text-xs text-gray-500">
                    <span
                      className={
                        article.is_review_completed
                          ? "mr-2 rounded bg-green-100 px-1.5 py-0.5 text-green-800"
                          : "mr-2 rounded bg-gray-100 px-1.5 py-0.5 text-gray-600"
                      }
                    >
                      {article.is_review_completed ? "確認済み" : "未確認"}
                    </span>
                    {article.content_edited_at && (
                      <span className="mr-2 rounded bg-blue-100 px-1.5 py-0.5 text-blue-800">
                        直した記事
                      </span>
                    )}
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
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(article)}
                    disabled={isSubmitting}
                  >
                    編集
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
