/**
 * ふりがなの読み辞書（サイト設定「ruby_dictionary」）の読み取り。
 * 「言葉＝読み」を1行に1つ書く。自動のふりがなの間違いを直すのに使う。
 */

export type RubyDictionaryEntry = {
  /** 表示する言葉（空白は取り除いてある） */
  word: string;
  /** 読み（ひらがな・カタカナ） */
  reading: string;
};

export type RubyDictionaryError = {
  /** 1から数えた行番号 */
  line: number;
  text: string;
};

const READING_PATTERN = /^[ぁ-ゖァ-ヺー・\s　]+$/;

/** 言葉の比較用に、空白を取り除く（「村山 隆」と「村山隆」を同じに扱う） */
export function normalizeRubyWord(word: string): string {
  return word.replace(/[\s　]+/g, "");
}

/**
 * 辞書の文章を読み取る。
 * - 区切りは「＝」か「=」。最初の1つだけを区切りとして見る。
 * - 空行と、#で始まる行は無視する。
 * - 読みがひらがな・カタカナでない行や、区切りのない行は、errors に入れる。
 * - 同じ言葉が複数あるときは、後に書いたものを使う。
 * - 長い言葉を先に並べる（「中山町」が「中山」より先に当たるように）。
 */
export function parseRubyDictionary(text: string): {
  entries: RubyDictionaryEntry[];
  errors: RubyDictionaryError[];
} {
  const map = new Map<string, string>();
  const errors: RubyDictionaryError[] = [];

  text.split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("#") || line.startsWith("＃")) return;

    const separatorIndex = line.search(/[＝=]/);
    if (separatorIndex <= 0) {
      errors.push({ line: index + 1, text: rawLine });
      return;
    }
    const word = normalizeRubyWord(line.slice(0, separatorIndex));
    const reading = line
      .slice(separatorIndex + 1)
      .trim()
      .replace(/[\s　]+/g, "");
    if (word === "" || reading === "" || !READING_PATTERN.test(reading)) {
      errors.push({ line: index + 1, text: rawLine });
      return;
    }
    map.set(word, reading);
  });

  const entries = [...map.entries()]
    .map(([word, reading]) => ({ word, reading }))
    .sort((a, b) => b.word.length - a.word.length);
  return { entries, errors };
}
