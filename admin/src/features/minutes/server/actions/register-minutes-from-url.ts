"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { routes } from "@/lib/routes";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import { parseMinutesName, parseUrlList } from "../../shared/parse-minutes-url";
import { existsMinutesBySourceUrl } from "../repositories/minutes-repository";
import { fetchMinutesPdf } from "../services/fetch-minutes-pdf";
import { registerMinutesPdf } from "../services/register-minutes-pdf";

// PDFを数値にするのに時間がかかるため（1回に1つのアドレスを処理する）
export type RegisterFromUrlResult =
  | { ok: true; title: string; chunkCount: number }
  | { ok: false; error: string; skipped?: boolean };

/** 町の公式サイトのPDFのアドレスから、会議録を登録する（1回に1つ） */
export async function registerMinutesFromUrl(
  url: string
): Promise<RegisterFromUrlResult> {
  try {
    await requireAdmin();

    const { urls, errors } = parseUrlList(url);
    if (errors.length > 0 || urls.length !== 1) {
      return {
        ok: false,
        error: errors[0]?.reason ?? "アドレスを1つ入れてください",
      };
    }
    const sourceUrl = urls[0];

    if (await existsMinutesBySourceUrl(sourceUrl)) {
      return { ok: false, skipped: true, error: "すでに登録済みです" };
    }

    const { title, meetingDate } = parseMinutesName(sourceUrl);
    const data = await fetchMinutesPdf(sourceUrl);
    const { chunkCount } = await registerMinutesPdf({
      data,
      title,
      meetingDate,
      sourceUrl,
    });

    revalidatePath(routes.minutes());
    return { ok: true, title, chunkCount };
  } catch (error) {
    console.error("Register minutes from url error:", error);
    return {
      ok: false,
      error: getErrorMessage(error, "会議録の登録中にエラーが発生しました"),
    };
  }
}
