"use server";

import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import { parseMinutesName, parseUrlList } from "../../shared/parse-minutes-url";
import { findRegisteredSourceUrls } from "../repositories/minutes-repository";
import { fetchMinutesPdfLinks } from "../services/fetch-minutes-list-page";

export type ListedPdf = {
  url: string;
  label: string;
  /** 登録したときの名前の案 */
  title: string;
  registered: boolean;
};

export type ListPdfLinksResult =
  | { ok: true; links: ListedPdf[] }
  | { ok: false; error: string };

/** 町の公式サイトの一覧ページから、PDFのリンクを探す（登録はしない） */
export async function listMinutesPdfLinks(
  pageUrl: string
): Promise<ListPdfLinksResult> {
  try {
    await requireAdmin();

    const { urls, errors } = parseUrlList(pageUrl);
    if (errors.length > 0 || urls.length !== 1) {
      return {
        ok: false,
        error: errors[0]?.reason ?? "ページのアドレスを1つ入れてください",
      };
    }

    const found = await fetchMinutesPdfLinks(urls[0]);
    const registered = await findRegisteredSourceUrls(found.map((l) => l.url));
    return {
      ok: true,
      links: found.map((link) => ({
        url: link.url,
        label: link.label,
        title: parseMinutesName(link.url).title,
        registered: registered.has(link.url),
      })),
    };
  } catch (error) {
    console.error("List minutes pdf links error:", error);
    return {
      ok: false,
      error: getErrorMessage(error, "ページの確認中にエラーが発生しました"),
    };
  }
}
