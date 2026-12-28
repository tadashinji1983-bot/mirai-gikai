/**
 * 会議録（PDFから取り出した文字）を、検索しやすい「発言のかたまり」に分ける。
 * 外部に依存しない純粋関数だけを置く。
 */

export type MinutesChunkDraft = {
  /** PDFのページ番号（1から） */
  page: number;
  /** 発言者（例：町長（佐藤俊晴君））。会議の冒頭など、発言者がいない部分は空文字 */
  speaker: string;
  content: string;
};

const NON_ASCII = "[^\\x00-\\x7f]";

/**
 * PDFから取り出した文字は、文字と文字のあいだに余計な空白が入ることがある。
 * 日本語どうしのあいだの空白を取り除く（英数字どうしの空白は残す）。
 */
export function normalizeJapaneseText(text: string): string {
  return text
    .replace(/\u3000/g, " ")
    .replace(new RegExp(`(?<=${NON_ASCII}) +(?=${NON_ASCII})`, "g"), "")
    .replace(
      new RegExp(
        `(?<=${NON_ASCII}) +(?=[A-Za-z0-9])|(?<=[A-Za-z0-9]) +(?=${NON_ASCII})`,
        "g"
      ),
      ""
    )
    .replace(/[ \t]+$/gm, "");
}

/** 行の先頭にある「町長（佐藤俊晴君）」のような発言者の書き出し */
const SPEAKER_PATTERN = /^([^\s（）]{1,25})（([^（）\s]{1,12}君)）\s*/;

export function formatSpeaker(role: string, name: string): string {
  return `${role}（${name}）`;
}

type Speech = { page: number; speaker: string; text: string };

/** ページごとの文字を、発言者ごとの発言に分ける */
export function splitIntoSpeeches(pages: readonly string[]): Speech[] {
  const speeches: Speech[] = [];
  let current: Speech | null = null;

  pages.forEach((rawPage, pageIndex) => {
    const page = pageIndex + 1;
    for (const rawLine of normalizeJapaneseText(rawPage).split(/\r?\n/)) {
      const line = rawLine.trim();
      if (line === "") continue;
      // ページ上部の、ページ番号だけの行は捨てる
      if (/^[0-9０-９]{1,3}$/.test(line)) continue;

      const m = SPEAKER_PATTERN.exec(line);
      if (m) {
        current = {
          page,
          speaker: formatSpeaker(m[1], m[2]),
          text: line.slice(m[0].length),
        };
        speeches.push(current);
        continue;
      }
      if (!current) {
        current = { page, speaker: "", text: line };
        speeches.push(current);
        continue;
      }
      // 行の折り返しなので、そのままつなぐ
      current.text += line;
    }
  });

  return speeches.filter((s) => s.text.trim() !== "");
}

/** 長い発言を、文の切れ目（。）で、maxLength 文字ほどずつに分ける */
export function splitTextBySentence(text: string, maxLength: number): string[] {
  const sentences = text.match(/[^。]+。?/g) ?? [text];
  const chunks: string[] = [];
  let buffer = "";
  for (const sentence of sentences) {
    if (buffer !== "" && buffer.length + sentence.length > maxLength) {
      chunks.push(buffer);
      buffer = "";
    }
    // 1文が長すぎるときは、文字数で区切る
    if (sentence.length > maxLength) {
      for (let i = 0; i < sentence.length; i += maxLength) {
        chunks.push(sentence.slice(i, i + maxLength));
      }
      continue;
    }
    buffer += sentence;
  }
  if (buffer !== "") chunks.push(buffer);
  return chunks;
}

export const DEFAULT_CHUNK_LENGTH = 600;

/** 会議録のページごとの文字を、検索用のかたまりにする */
export function buildMinutesChunks(
  pages: readonly string[],
  maxLength = DEFAULT_CHUNK_LENGTH
): MinutesChunkDraft[] {
  return splitIntoSpeeches(pages).flatMap((speech) =>
    splitTextBySentence(speech.text, maxLength).map((content) => ({
      page: speech.page,
      speaker: speech.speaker,
      content,
    }))
  );
}

/** 検索のために数値にする文章（発言者を頭につけて、誰の発言かも手がかりにする） */
export function chunkEmbeddingInput(chunk: MinutesChunkDraft): string {
  return chunk.speaker ? `${chunk.speaker} ${chunk.content}` : chunk.content;
}
