import "server-only";

import { embedTexts } from "@mirai-gikai/shared/minutes/embed-texts";
import { buildMinutesContextSection } from "@mirai-gikai/shared/minutes/format-minutes-context";
import {
  hasMinutesChunks,
  searchMinutesChunks,
} from "../repositories/minutes-repository";

const MATCH_COUNT = 8;
const MAX_QUESTION_CHARS = 500;

/**
 * 質問に近い会議録の発言を探し、AIへの指示文に足す「会議録の抜粋」を返す。
 * 会議録が登録されていないとき、近い発言がないとき、失敗したときは空文字
 * （会議録が使えなくても、チャット自体は止めない）。
 */
export async function findMinutesContext(question: string): Promise<string> {
  const text = question.trim().slice(0, MAX_QUESTION_CHARS);
  if (text === "") return "";
  try {
    if (!(await hasMinutesChunks())) return "";
    const [embedding] = await embedTexts([text]);
    const hits = await searchMinutesChunks(embedding, MATCH_COUNT);
    return buildMinutesContextSection(hits);
  } catch (error) {
    console.error("Failed to find minutes context:", error);
    return "";
  }
}
