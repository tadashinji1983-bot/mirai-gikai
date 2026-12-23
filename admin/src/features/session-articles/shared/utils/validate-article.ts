import { isArticleKind } from "@mirai-gikai/shared/session-articles/kinds";
import type { SessionArticleInput } from "../types";

const MAX_TITLE = 100;
const MAX_CONTENT = 20000;
const MAX_SIMPLE_CONTENT = 5000;

/** 入力のエラーを日本語で返す。問題なければ null。 */
export function validateArticleInput(
  input: SessionArticleInput
): string | null {
  if (!isArticleKind(input.kind)) return "記事の種類を選んでください";

  const title = input.title.trim();
  if (title.length === 0) return "タイトルを入力してください";
  if (title.length > MAX_TITLE) {
    return `タイトルは${MAX_TITLE}文字以内にしてください`;
  }

  const content = input.content.trim();
  if (content.length === 0) return "本文を入力してください";
  if (content.length > MAX_CONTENT) {
    return `本文は${MAX_CONTENT}文字以内にしてください`;
  }

  if (input.simple_content.trim().length > MAX_SIMPLE_CONTENT) {
    return `簡単な説明は${MAX_SIMPLE_CONTENT}文字以内にしてください`;
  }

  if (!Number.isInteger(input.sort_order)) {
    return "並び順は整数で入力してください";
  }

  return null;
}

/** 新しい記事の識別子（会期の中で重ならない英数字）を作る */
export function generateArticleSlug(random: () => number = Math.random) {
  const part = Math.floor(random() * 36 ** 6)
    .toString(36)
    .padStart(6, "0");
  return `a-${part}`;
}
