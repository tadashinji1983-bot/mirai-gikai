"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { routes } from "@/lib/routes";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import { trimOrNull } from "@/lib/utils/normalize-string";
import type {
  ArticlePublishStatus,
  SessionArticleInput,
} from "../../shared/types";
import {
  generateArticleSlug,
  validateArticleInput,
} from "../../shared/utils/validate-article";
import {
  createArticleRecord,
  deleteArticleRecord,
  updateArticleIsFeatured,
  updateArticlePublishStatus,
  updateArticleRecord,
} from "../repositories/session-article-repository";

function toFields(input: SessionArticleInput) {
  return {
    publish_status: input.publish_status,
    is_featured: input.is_featured,
    kind: input.kind,
    title: input.title.trim(),
    summary: trimOrNull(input.summary),
    content: input.content.trim(),
    source_pages: trimOrNull(input.source_pages),
    sort_order: input.sort_order,
  };
}

// 公開側（web）の記事ページは、毎回DBから読むので、キャッシュの更新は要らない。
export async function createSessionArticle(
  dietSessionId: string,
  input: SessionArticleInput
) {
  try {
    await requireAdmin();
    const validationError = validateArticleInput(input);
    if (validationError) return { error: validationError };

    await createArticleRecord(
      dietSessionId,
      generateArticleSlug(),
      toFields(input)
    );
    revalidatePath(routes.articlesOfSession(dietSessionId));
    return { success: true };
  } catch (error) {
    console.error("Create session article error:", error);
    return {
      error: getErrorMessage(error, "記事の作成中にエラーが発生しました"),
    };
  }
}

export async function updateSessionArticle(
  dietSessionId: string,
  id: string,
  input: SessionArticleInput
) {
  try {
    await requireAdmin();
    const validationError = validateArticleInput(input);
    if (validationError) return { error: validationError };

    await updateArticleRecord(id, toFields(input));
    revalidatePath(routes.articlesOfSession(dietSessionId));
    return { success: true };
  } catch (error) {
    console.error("Update session article error:", error);
    return {
      error: getErrorMessage(error, "記事の更新中にエラーが発生しました"),
    };
  }
}

export async function deleteSessionArticle(dietSessionId: string, id: string) {
  try {
    await requireAdmin();
    await deleteArticleRecord(id);
    revalidatePath(routes.articlesOfSession(dietSessionId));
    return { success: true };
  } catch (error) {
    console.error("Delete session article error:", error);
    return {
      error: getErrorMessage(error, "記事の削除中にエラーが発生しました"),
    };
  }
}

/** 一覧から、公開状態（下書き／公開中）を切り替える */
export async function setSessionArticlePublishStatus(
  dietSessionId: string,
  id: string,
  publishStatus: ArticlePublishStatus
) {
  try {
    await requireAdmin();
    if (publishStatus !== "draft" && publishStatus !== "published") {
      return { error: "公開状態が正しくありません" };
    }
    await updateArticlePublishStatus(id, publishStatus);
    revalidatePath(routes.articlesOfSession(dietSessionId));
    return { success: true };
  } catch (error) {
    console.error("Set article publish status error:", error);
    return {
      error: getErrorMessage(error, "公開状態の更新中にエラーが発生しました"),
    };
  }
}

/** 一覧から、「注目」をオン・オフする */
export async function setSessionArticleFeatured(
  dietSessionId: string,
  id: string,
  isFeatured: boolean
) {
  try {
    await requireAdmin();
    await updateArticleIsFeatured(id, isFeatured);
    revalidatePath(routes.articlesOfSession(dietSessionId));
    return { success: true };
  } catch (error) {
    console.error("Set article featured error:", error);
    return {
      error: getErrorMessage(error, "注目の更新中にエラーが発生しました"),
    };
  }
}
