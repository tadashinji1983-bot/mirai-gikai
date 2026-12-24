"use server";

import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import {
  invalidateWebCache,
  WEB_CACHE_TAGS,
} from "@/lib/utils/cache-invalidation";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import { updateDietSessionHeroImage } from "../repositories/diet-session-repository";

/** 過去の議会ページ上部の画像を入れ替える（null で自動生成に戻す） */
export async function updateDietSessionHeroImageAction(input: {
  id: string;
  heroImageUrl: string | null;
}) {
  try {
    await requireAdmin();

    const url = input.heroImageUrl?.trim() || null;
    if (url && !/^https?:\/\//.test(url)) {
      return { error: "画像のURLが正しくありません" };
    }

    const data = await updateDietSessionHeroImage(input.id, url);
    await invalidateWebCache([WEB_CACHE_TAGS.DIET_SESSIONS]);
    return { data };
  } catch (error) {
    console.error("Update diet session hero image error:", error);
    return {
      error: getErrorMessage(error, "画像の更新中にエラーが発生しました"),
    };
  }
}
