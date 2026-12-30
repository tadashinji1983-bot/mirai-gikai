import "server-only";

import { embedTexts } from "@mirai-gikai/shared/minutes/embed-texts";
import {
  buildMinutesChunks,
  chunkEmbeddingInput,
} from "@mirai-gikai/shared/minutes/split-minutes";
import { MAX_MINUTES_CHUNKS } from "../../shared/validate-minutes-input";
import {
  deleteMinutesDocument,
  insertMinutesChunks,
  insertMinutesDocument,
  updateMinutesChunkCount,
} from "../repositories/minutes-repository";
import { extractPdfPages } from "./extract-pdf-pages";

const INSERT_BATCH = 100;

export class MinutesRegistrationError extends Error {}

/**
 * 会議録のPDFを、検索できる形にして保存する。
 * 途中で失敗したときは、保存したぶんを残さない。
 */
export async function registerMinutesPdf(input: {
  data: ArrayBuffer;
  title: string;
  meetingDate: string | null;
  sourceUrl: string | null;
}): Promise<{ chunkCount: number }> {
  const pages = await extractPdfPages(input.data);
  const chunks = buildMinutesChunks(pages);
  if (chunks.length === 0) {
    throw new MinutesRegistrationError(
      "PDFから文字を取り出せませんでした。画像のPDF（スキャンしたもの）には対応していません"
    );
  }
  if (chunks.length > MAX_MINUTES_CHUNKS) {
    throw new MinutesRegistrationError(
      `発言が多すぎます（${chunks.length}件。上限は${MAX_MINUTES_CHUNKS}件）`
    );
  }

  // 先に数値を作る。失敗したら、何も保存しない
  const embeddings = await embedTexts(chunks.map(chunkEmbeddingInput));

  const documentId = await insertMinutesDocument({
    title: input.title,
    meeting_date: input.meetingDate,
    source_url: input.sourceUrl,
    page_count: pages.length,
  });
  try {
    for (let start = 0; start < chunks.length; start += INSERT_BATCH) {
      await insertMinutesChunks(
        chunks.slice(start, start + INSERT_BATCH).map((chunk, i) => ({
          document_id: documentId,
          chunk_index: start + i,
          page: chunk.page,
          speaker: chunk.speaker,
          content: chunk.content,
          embedding: embeddings[start + i],
        }))
      );
    }
    await updateMinutesChunkCount(documentId, chunks.length);
  } catch (error) {
    await deleteMinutesDocument(documentId).catch(() => undefined);
    throw error;
  }
  return { chunkCount: chunks.length };
}
