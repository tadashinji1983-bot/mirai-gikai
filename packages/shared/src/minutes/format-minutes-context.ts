/** 検索で見つかった会議録の発言 */
export type MinutesHit = {
  title: string;
  meeting_date: string | null;
  page: number;
  speaker: string;
  content: string;
  similarity: number;
};

/** これより近さが低い発言は、質問と関係がないとみなして使わない */
export const MIN_MINUTES_SIMILARITY = 0.3;
/** AIに渡す会議録の抜粋の、最大の文字数 */
export const MAX_MINUTES_CONTEXT_CHARS = 6000;

/** 「2025-06-11」を「2025年6月11日」にする。日付が無ければ空文字 */
export function formatMeetingDate(date: string | null): string {
  const m = date ? /^(\d{4})-(\d{2})-(\d{2})/.exec(date) : null;
  return m ? `${m[1]}年${Number(m[2])}月${Number(m[3])}日` : "";
}

/** 出典の表記（例：令和7年第3回定例会会議録 2025年6月11日 p.13 町長（佐藤俊晴君）） */
export function formatMinutesCitation(hit: MinutesHit): string {
  return [
    hit.title,
    formatMeetingDate(hit.meeting_date),
    `p.${hit.page}`,
    hit.speaker,
  ]
    .filter((part) => part !== "")
    .join(" ");
}

/**
 * 見つかった発言を、AIへの指示文に差し込む「会議録の抜粋」にする。
 * 近さが低いものは使わず、文字数の上限を超えない範囲で、近い順に入れる。
 * 使える発言が無ければ、空文字（セクションごと出さない）。
 */
export function buildMinutesContextSection(hits: readonly MinutesHit[]): string {
  const usable = hits
    .filter((h) => h.similarity >= MIN_MINUTES_SIMILARITY)
    .sort((a, b) => b.similarity - a.similarity);

  const entries: string[] = [];
  let total = 0;
  for (const hit of usable) {
    const entry = `【${formatMinutesCitation(hit)}】\n${hit.content}`;
    if (entries.length > 0 && total + entry.length > MAX_MINUTES_CONTEXT_CHARS) {
      break;
    }
    entries.push(entry);
    total += entry.length;
  }
  if (entries.length === 0) return "";

  return `

## 会議録の抜粋（質問に近い発言）

質問に関係する場合だけ、次の発言を根拠にして答えてください。使ったときは、答えの最後に、使った発言の出典（【】の中の表記）を書いてください。質問と関係がなければ、使わなくてかまいません。発言者が実際に言っていないことは、言ったことにしないでください。

${entries.join("\n\n")}
`;
}
