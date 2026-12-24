"use client";

import { ARTICLE_KIND_LABELS } from "@mirai-gikai/shared/session-articles/kinds";
import { ExternalLink } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { env } from "@/lib/env";
import { routes } from "@/lib/routes";
import {
  createSessionArticle,
  updateSessionArticle,
} from "../../server/actions/save-session-article";
import type { SessionArticle, SessionArticleInput } from "../../shared/types";
import {
  articleToForm,
  emptyArticleForm,
} from "../../shared/utils/article-form";

type Props = {
  dietSessionId: string;
  /** 公開サイトの記事ページのURLを作るための、会期のslug（未設定なら null） */
  sessionSlug: string | null;
  /** 編集する記事。新規作成のときは null */
  article: SessionArticle | null;
  /** 新規作成のときの並び順 */
  nextSortOrder: number;
};

/** 記事の編集ページ（議案の編集ページと同じ、1件ごとの画面） */
export function ArticleEditForm({
  dietSessionId,
  sessionSlug,
  article,
  nextSortOrder,
}: Props) {
  const router = useRouter();
  const [form, setForm] = useState<SessionArticleInput>(
    article ? articleToForm(article) : emptyArticleForm(nextSortOrder)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const set = <K extends keyof SessionArticleInput>(
    key: K,
    value: SessionArticleInput[K]
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const result = article
        ? await updateSessionArticle(dietSessionId, article.id, form)
        : await createSessionArticle(dietSessionId, form);

      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(article ? "記事を保存しました" : "記事を追加しました");
      router.push(routes.articlesOfSession(dietSessionId) as Route);
      router.refresh();
    } catch (error) {
      console.error("Save session article error:", error);
      toast.error("記事の保存に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  const publicUrl =
    article && article.publish_status === "published" && sessionSlug
      ? `${env.webUrl}/kokkai/${sessionSlug}/dayori/${article.slug}`
      : null;

  return (
    <div className="space-y-4">
      {publicUrl && (
        <Button variant="outline" size="sm" asChild>
          <a href={publicUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" />
            公開ページ
          </a>
        </Button>
      )}
      <section className="space-y-4 rounded-lg border bg-white p-6">
        <h2 className="text-lg font-semibold">
          {article ? "記事を編集" : "記事を追加"}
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
                  <option value="draft">下書き（公開サイトに出さない）</option>
                  <option value="published">公開中</option>
                </select>
              </div>
              <label className="flex items-center gap-2" htmlFor="art-featured">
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
          <Button variant="outline" asChild>
            <Link href={routes.articlesOfSession(dietSessionId) as Route}>
              一覧に戻る
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
