import "server-only";

import { isAllowedMinutesHost } from "../../shared/parse-minutes-url";
import { MAX_MINUTES_PDF_BYTES } from "../../shared/validate-minutes-input";
import { MinutesRegistrationError } from "./register-minutes-pdf";

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 25_000;

/**
 * 町の公式サイトからPDFを取ってくる。
 * 町の公式サイト以外には、転送されても行かない（転送のたびに確かめる）。
 */
export async function fetchMinutesPdf(url: string): Promise<ArrayBuffer> {
  let current = new URL(url);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (
      current.protocol !== "https:" ||
      !isAllowedMinutesHost(current.hostname)
    ) {
      throw new MinutesRegistrationError(
        "町の公式サイトのアドレスだけ取り込めます"
      );
    }
    const res = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch(() => {
      throw new MinutesRegistrationError(
        "町のサイトに接続できませんでした。ファイルを保存して、ファイルから登録してください"
      );
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) break;
      current = new URL(location, current);
      continue;
    }
    if (!res.ok) {
      throw new MinutesRegistrationError(
        `PDFを取得できませんでした（ステータス ${res.status}）。アドレスを確認してください`
      );
    }
    const length = Number(res.headers.get("content-length") ?? "0");
    if (length > MAX_MINUTES_PDF_BYTES) {
      throw new MinutesRegistrationError("PDFが4MBを超えています");
    }
    const data = await res.arrayBuffer();
    if (data.byteLength > MAX_MINUTES_PDF_BYTES) {
      throw new MinutesRegistrationError("PDFが4MBを超えています");
    }
    // PDFの先頭は「%PDF」
    const head = new TextDecoder().decode(data.slice(0, 5));
    if (!head.startsWith("%PDF")) {
      throw new MinutesRegistrationError(
        "PDFではないページです。PDFそのもののアドレスを入れてください"
      );
    }
    return data;
  }
  throw new MinutesRegistrationError("アドレスの転送が多すぎます");
}
