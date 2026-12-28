import "server-only";

import { extractText, getDocumentProxy } from "unpdf";

/** PDFから、ページごとの文字を取り出す */
export async function extractPdfPages(data: ArrayBuffer): Promise<string[]> {
  const pdf = await getDocumentProxy(new Uint8Array(data));
  const { text } = await extractText(pdf, { mergePages: false });
  return text;
}
