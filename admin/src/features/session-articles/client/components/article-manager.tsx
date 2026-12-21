"use client";

import {
  ARTICLE_KIND_LABELS,
  getArticleKindLabel,
} from "@mirai-gikai/shared/session-articles/kinds";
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
import { Textarea } from "@/components/ui/textarea";
import {
  createSessionArticle,
  deleteSessionArticle,
  updateSessionArticle,
} from "../../server/actions/save-session-article";
import type { SessionArticle, SessionArticleInput } from "../../shared/types";

type Props = {
  dietSessionId: string;
  articles: SessionArticle[];
};

const emptyForm = (sortOrder: number): SessionArticleInput => ({
  kind: "committee",
  title: "",
  summary: "",
  content: "",
  source_pages: "",
  sort_order: sortOrder,
});

const toForm = (a: SessionArticle): SessionArticleInput => ({
  kind: a.kind,
  title: a.title,
  summary: a.summary ?? "",
  content: a.content,
  source_pages: a.source_pages ?? "",
  sort_order: a.sort_order,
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

          <div className="grid gap-4 md:grid-cols-3">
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
            <div className="space-y-1 text-sm">
              <Label htmlFor="art-sort" className="font-medium">
                並び順（小さいほど上）
              </Label>
              <Input
                id="art-sort"
                type="number"
                value={Number.isNaN(form.sort_order) ? "" : form.sort_order}
                onChange={(e) => set("sort_order", e.target.valueAsNumber)}
                disabled={isSubmitting}
              />
            </div>
          </div>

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

          <div className="block space-y-1 text-sm">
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

          <div className="block space-y-1 text-sm">
            <Label htmlFor="art-content" className="font-medium">
              本文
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
          </div>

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
            {articles.map((article) => (
              <div
                key={article.id}
                className="flex items-center justify-between gap-4 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{article.title}</div>
                  <div className="text-xs text-gray-500">
                    {getArticleKindLabel(article.kind)}
                    {article.source_pages && ` ／ ${article.source_pages}`}
                    {` ／ 並び順 ${article.sort_order}`}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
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
