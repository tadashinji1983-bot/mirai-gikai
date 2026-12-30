import "server-only";

import { extractPdfLinks, type PdfLink } from "../../shared/extract-pdf-links";
import { isAllowedMinutesHost } from "../../shared/parse-minutes-url";
import { MinutesRegistrationError } from "./register-minutes-pdf";

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 20_000;
const MAX_HTML_BYTES = 2 * 1024 * 1024;

/** 町の公式サイトの一覧ページを取ってきて、PDFのリンクを集める */
export async function fetchMinutesPdfLinks(
  pageUrl: string
): Promise<PdfLink[]> {
  let current = new URL(pageUrl);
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
        "町のサイトに接続できませんでした。PDFのアドレスを直接貼って登録してください"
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
        `ページを取得できませんでした（ステータス ${res.status}）`
      );
    }
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength > MAX_HTML_BYTES) {
      throw new MinutesRegistrationError("ページが大きすぎます");
    }
    return extractPdfLinks(
      new TextDecoder("utf-8").decode(buffer),
      current.toString()
    );
  }
  throw new MinutesRegistrationError("アドレスの転送が多すぎます");
}
