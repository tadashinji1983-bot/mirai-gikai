export const MAX_MINUTES_PDF_BYTES = 4 * 1024 * 1024;
export const MAX_MINUTES_CHUNKS = 1500;

type Valid = {
  title: string;
  meetingDate: string | null;
  sourceUrl: string | null;
};

/** 登録フォームの入力を確かめる。問題があれば、その説明を返す */
export function validateMinutesInput(raw: {
  title: string;
  meetingDate: string;
  sourceUrl: string;
  fileSize: number;
}): Valid | { error: string } {
  const title = raw.title.trim();
  if (title === "") return { error: "会議録の名前を入れてください" };
  if (title.length > 100) return { error: "名前は100文字以内にしてください" };

  if (raw.fileSize <= 0) return { error: "PDFを選んでください" };
  if (raw.fileSize > MAX_MINUTES_PDF_BYTES) {
    return { error: "PDFは4MB以下にしてください" };
  }

  const meetingDate = raw.meetingDate.trim();
  if (meetingDate !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(meetingDate)) {
    return { error: "日付の形式が正しくありません" };
  }

  const sourceUrl = raw.sourceUrl.trim();
  if (sourceUrl !== "" && !/^https:\/\/\S+$/.test(sourceUrl)) {
    return { error: "元のページのアドレスは https:// で始めてください" };
  }

  return {
    title,
    meetingDate: meetingDate === "" ? null : meetingDate,
    sourceUrl: sourceUrl === "" ? null : sourceUrl,
  };
}
