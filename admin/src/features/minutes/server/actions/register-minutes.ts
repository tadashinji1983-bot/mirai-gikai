"use server";

import { embedTexts } from "@mirai-gikai/shared/minutes/embed-texts";
import {
  buildMinutesChunks,
  chunkEmbeddingInput,
} from "@mirai-gikai/shared/minutes/split-minutes";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { routes } from "@/lib/routes";
import { getErrorMessage } from "@/lib/utils/get-error-message";
import {
  MAX_MINUTES_CHUNKS,
  validateMinutesInput,
} from "../../shared/validate-minutes-input";
import {
  deleteMinutesDocument,
  insertMinutesChunks,
  insertMinutesDocument,
  updateMinutesChunkCount,
} from "../repositories/minutes-repository";
import { extractPdfPages } from "../services/extract-pdf-pages";

const INSERT_BATCH = 100;

/** 会議録のPDFを、検索できる形にして登録する */
export async function registerMinutes(formData: FormData) {
  let documentId: string | null = null;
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

    const pages = await extractPdfPages(await file.arrayBuffer());
    const chunks = buildMinutesChunks(pages);
    if (chunks.length === 0) {
      return {
        error:
          "PDFから文字を取り出せませんでした。画像のPDF（スキャンしたもの）には対応していません",
      };
    }
    if (chunks.length > MAX_MINUTES_CHUNKS) {
      return {
        error: `発言が多すぎます（${chunks.length}件。上限は${MAX_MINUTES_CHUNKS}件）。PDFを分けて登録してください`,
      };
    }

    // 先に数値を作る。失敗したら、何も保存しない
    const embeddings = await embedTexts(chunks.map(chunkEmbeddingInput));

    documentId = await insertMinutesDocument({
      title: input.title,
      meeting_date: input.meetingDate,
      source_url: input.sourceUrl,
      page_count: pages.length,
    });
    for (let start = 0; start < chunks.length; start += INSERT_BATCH) {
      await insertMinutesChunks(
        chunks.slice(start, start + INSERT_BATCH).map((chunk, i) => ({
          document_id: documentId as string,
          chunk_index: start + i,
          page: chunk.page,
          speaker: chunk.speaker,
          content: chunk.content,
          embedding: embeddings[start + i],
        }))
      );
    }
    await updateMinutesChunkCount(documentId, chunks.length);

    revalidatePath(routes.minutes());
    return { ok: true as const, chunkCount: chunks.length };
  } catch (error) {
    console.error("Register minutes error:", error);
    // 途中まで保存したものは、残さない
    if (documentId) {
      await deleteMinutesDocument(documentId).catch(() => undefined);
    }
    return {
      error: getErrorMessage(error, "会議録の登録中にエラーが発生しました"),
    };
  }
}
