"use client";

import { RotateCcw } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dropzone } from "@/components/ui/dropzone";
import {
  deleteThumbnail,
  uploadThumbnail,
} from "@/features/bills-edit/client/lib/thumbnail-storage";
import { env } from "@/lib/env";
import { updateDietSessionHeroImageAction } from "../../server/actions/update-diet-session-hero-image";
import { resizeImageForUpload } from "../utils/resize-image";

type Props = {
  sessionId: string;
  slug: string | null;
  heroImageUrl: string | null;
};

/**
 * 「過去の議会」ページ上部の画像の確認と入れ替え。
 * 何も登録しなければ、会期名入りの画像が自動で作られる。
 */
export function SessionHeroImageEditor({
  sessionId,
  slug,
  heroImageUrl,
}: Props) {
  const [url, setUrl] = useState(heroImageUrl);
  const [isBusy, setIsBusy] = useState(false);

  const autoImageUrl = slug
    ? `${env.webUrl}/api/og/session?slug=${encodeURIComponent(slug)}`
    : null;
  const previewUrl = url ?? autoImageUrl;

  const save = async (next: string | null) => {
    const result = await updateDietSessionHeroImageAction({
      id: sessionId,
      heroImageUrl: next,
    });
    if (result.error) {
      toast.error(result.error);
      return false;
    }
    setUrl(next);
    return true;
  };

  const handleFilesAccepted = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setIsBusy(true);
    try {
      const resized = await resizeImageForUpload(file);
      const uploaded = await uploadThumbnail(
        resized,
        sessionId,
        "session-hero"
      );
      if (uploaded.error || !uploaded.url) {
        toast.error(uploaded.error ?? "アップロードに失敗しました");
        return;
      }
      const previous = url;
      if (await save(uploaded.url)) {
        toast.success("画像を入れ替えました");
        // 古い画像は容量節約のため削除する（失敗しても続行）
        if (previous) await deleteThumbnail(previous);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleReset = async () => {
    if (!url) return;
    setIsBusy(true);
    try {
      const previous = url;
      if (await save(null)) {
        toast.success("自動で作る画像に戻しました");
        await deleteThumbnail(previous);
      }
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-md border bg-gray-50 p-3">
      <div className="text-sm font-medium">
        「過去の議会」ページ上部の画像
        <span className="ml-2 text-xs font-normal text-gray-500">
          {url ? "入れ替えた画像を使用中" : "会期名入りの画像を自動で作成中"}
        </span>
      </div>

      {previewUrl ? (
        <div className="relative h-32 w-full max-w-md overflow-hidden rounded-md border">
          <Image
            src={previewUrl}
            alt="過去の議会ページ上部の画像"
            fill
            unoptimized={!url}
            className="object-cover"
            sizes="448px"
          />
        </div>
      ) : (
        <p className="text-xs text-gray-500">
          スラッグを設定すると、自動で作られる画像をここで確認できます。
        </p>
      )}

      <Dropzone
        onFilesAccepted={handleFilesAccepted}
        maxFiles={1}
        maxSize={5 * 1024 * 1024}
        accept={{ "image/*": [".png", ".jpg", ".jpeg", ".webp"] }}
        disabled={isBusy}
      />
      <p className="text-xs text-gray-500">
        PNG・JPEG・WebP、5MBまで。大きい画像は自動で縮小して保存します。横長（約
        16:5）がおすすめです。
      </p>

      {url && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleReset}
          disabled={isBusy}
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          自動で作る画像に戻す
        </Button>
      )}
      {isBusy && <p className="text-sm text-blue-600">処理中...</p>}
    </div>
  );
}
