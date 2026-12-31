import { isAllowedMinutesHost } from "./parse-minutes-url";

export type PdfLink = {
  url: string;
  /** ページに書かれているリンクの文字（なければ空文字） */
  label: string;
};

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
};

function decodeEntities(text: string): string {
  return text.replace(/&(?:amp|lt|gt|quot|nbsp|#39);/g, (m) => ENTITIES[m]);
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * ページのHTMLから、PDFへのリンクを集める。
 * - 末尾が .pdf のリンクだけ
 * - 町の公式サイトのものだけ（https）
 * - 同じアドレスは1つにまとめる
 */
export function extractPdfLinks(html: string, pageUrl: string): PdfLink[] {
  const links: PdfLink[] = [];
  const seen = new Set<string>();
  const anchor = /<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi;

  for (const m of html.matchAll(anchor)) {
    const href = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[1]);
    const raw = href?.[1] ?? href?.[2];
    if (!raw) continue;

    let url: URL;
    try {
      url = new URL(decodeEntities(raw.trim()), pageUrl);
    } catch {
      continue;
    }
    url.hash = "";
    if (url.protocol !== "https:" || !isAllowedMinutesHost(url.hostname)) {
      continue;
    }
    if (!/\.pdf$/i.test(url.pathname)) continue;

    const key = url.toString();
    if (seen.has(key)) continue;
    seen.add(key);
    links.push({ url: key, label: stripTags(m[2]) });
  }
  return links;
}
