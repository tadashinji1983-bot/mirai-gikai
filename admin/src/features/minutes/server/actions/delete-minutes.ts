"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { routes } from "@/lib/routes";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import { deleteMinutesDocument } from "../repositories/minutes-repository";

/** 登録した会議録を消す（やり直すときは、消してから登録しなおす） */
export async function deleteMinutes(id: string) {
  try {
    await requireAdmin();
    await deleteMinutesDocument(id);
    revalidatePath(routes.minutes());
    return { ok: true as const };
  } catch (error) {
    console.error("Delete minutes error:", error);
    return {
      error: getErrorMessage(error, "会議録の削除中にエラーが発生しました"),
    };
  }
}
