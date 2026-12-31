import { DeleteMinutesButton } from "@/features/minutes/client/components/delete-minutes-button";
import { MinutesPageForm } from "@/features/minutes/client/components/minutes-page-form";
import { MinutesUploadForm } from "@/features/minutes/client/components/minutes-upload-form";
import { MinutesUrlForm } from "@/features/minutes/client/components/minutes-url-form";
import { findAllMinutesDocuments } from "@/features/minutes/server/repositories/minutes-repository";

// PDFを数値にするのに時間がかかるため
export const maxDuration = 60;

export default async function MinutesPage() {
  const documents = await findAllMinutesDocuments();

  return (
    <div className="container mx-auto max-w-3xl space-y-8 py-8">
      <div>
        <h1 className="mb-2 text-2xl font-bold">会議録（AIの資料）</h1>
        <p className="text-sm text-gray-600">
          会議録のPDFを登録すると、AIが質問に答えるとき、近い発言を探して根拠にします（出典の会議名・日・ページ・発言者つき）。
          登録した内容は、公開サイトには表示されません。AIの回答の根拠としてだけ使います。
        </p>
        <p className="mt-2 text-sm text-gray-600">
          登録する前に、議会事務局に、会議録の二次利用（AIの資料として使うこと）を確認してください。スキャンした画像のPDFは、文字を取り出せないため登録できません。
        </p>
      </div>

      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">
          一覧ページから、PDFを探して登録する
        </h2>
        <MinutesPageForm />
      </section>

      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">
          PDFのアドレスを貼って、まとめて登録する
        </h2>
        <MinutesUrlForm />
      </section>

      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-1 text-lg font-semibold">ファイルから登録する</h2>
        <p className="mb-4 text-sm text-gray-600">
          アドレスから取り込めないときに使います（町のサイトに接続できない場合など）。
        </p>
        <MinutesUploadForm />
      </section>

      <section className="rounded-lg border bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">登録済みの会議録</h2>
        {documents.length === 0 ? (
          <p className="text-sm text-gray-500">まだ登録がありません。</p>
        ) : (
          <ul className="divide-y">
            {documents.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{doc.title}</p>
                  <p className="text-xs text-gray-500">
                    {doc.meeting_date ?? "日付なし"} ／ {doc.page_count}
                    ページ ／ 発言 {doc.chunk_count}件
                  </p>
                </div>
                <DeleteMinutesButton id={doc.id} title={doc.title} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
