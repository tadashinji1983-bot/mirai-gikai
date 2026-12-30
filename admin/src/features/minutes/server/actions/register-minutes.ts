"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { routes } from "@/lib/routes";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import { validateMinutesInput } from "../../shared/validate-minutes-input";
import { registerMinutesPdf } from "../services/register-minutes-pdf";

/** 会議録のPDFファイルを、検索できる形にして登録する */
export async function registerMinutes(formData: FormData) {
  try {
    await requireAdmin();

    const file = formData.get("file");
    const input = validateMinutesInput({
      title: String(formData.get("title") ?? ""),
      meetingDate: String(formData.get("meetingDate") ?? ""),
      sourceUrl: String(formData.get("sourceUrl") ?? ""),
      fileSize: file instanceof File ? file.size : 0,
    });
    if ("error" in input) return { error: input.error };
    if (!(file instanceof File)) return { error: "PDFを選んでください" };

    const { chunkCount } = await registerMinutesPdf({
      data: await file.arrayBuffer(),
      title: input.title,
      meetingDate: input.meetingDate,
      sourceUrl: input.sourceUrl,
    });

    revalidatePath(routes.minutes());
    return { ok: true as const, chunkCount };
  } catch (error) {
    console.error("Register minutes error:", error);
    return {
      error: getErrorMessage(error, "会議録の登録中にエラーが発生しました"),
    };
  }
}
