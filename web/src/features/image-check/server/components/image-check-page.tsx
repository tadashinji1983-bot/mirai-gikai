import Image from "next/image";
import { getActiveDietSession } from "@/features/diet-sessions/server/loaders/get-active-diet-session";

type Slot = {
  label: string;
  file: string;
  src: string;
  width: number;
  height: number;
  where: string;
};

const SLOTS: Slot[] = [
  {
    label: "① ロゴ",
    file: "img/logo.svg",
    src: "/img/logo.svg",
    width: 42,
    height: 36,
    where: "ヘッダー左上、フッター、メニュー",
  },
  {
    label: "② サービスロゴ",
    file: "img/service-logo.svg",
    src: "/img/service-logo.svg",
    width: 136,
    height: 25,
    where: "ヘッダー（①の右隣）",
  },
  {
    label: "⑥ アプリアイコン（512×512）",
    file: "icons/pwa/icon_android_512.png",
    src: "/icons/pwa/icon_android_512.png",
    width: 512,
    height: 512,
    where: "スマホのホーム画面に追加したとき（Android）",
  },
  {
    label: "⑥ アプリアイコン（180×180）",
    file: "icons/pwa/icon_ios.png",
    src: "/icons/pwa/icon_ios.png",
    width: 180,
    height: 180,
    where: "スマホのホーム画面に追加したとき（iPhone）",
  },
  {
    label: "C 共有画像（1200×630）",
    file: "ogp.jpg",
    src: "/ogp.jpg",
    width: 1200,
    height: 630,
    where: "議案・記事ページなどをSNSで共有したとき",
  },
  {
    label: "B 号数入りの共有画像（1200×630）",
    file: "img/ogp-base.png ＋ 号数",
    src: "/api/og/issue?n=39",
    width: 1200,
    height: 630,
    where: "トップページをSNSで共有したとき（例：No.39）",
  },
  {
    label: "G 読書のイラスト（721×766）",
    file: "images/readingbook_woman_green.png",
    src: "/images/readingbook_woman_green.png",
    width: 721,
    height: 766,
    where: "議案ページの「やさしい説明」の案内カード",
  },
];

/** 画像の置き場所を、原寸で確認するための一時ページ（公開前に削除する） */
export async function ImageCheckPage() {
  const session = await getActiveDietSession().catch(() => null);
  const slots: Slot[] = [...SLOTS];
  if (session?.slug) {
    slots.splice(5, 0, {
      label: `A 会期の見出し画像（1600×570）`,
      file: "img/hero-base.png ＋ 会期名",
      src: `/api/og/session?slug=${encodeURIComponent(session.slug)}`,
      width: 1600,
      height: 570,
      where: "会期ページ（議案一覧）の上部",
    });
  }

  return (
    <main className="mx-auto max-w-[1700px] space-y-10 p-6">
      <header>
        <h1 className="text-2xl font-bold text-mirai-text">
          画像の確認ページ（一時）
        </h1>
        <p className="mt-2 text-sm text-mirai-text-secondary">
          番号入りの仮画像を、原寸で並べています。画像の外側の点線が、実際の大きさです。公開前にこのページは削除します。
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-mirai-text">
          ヘッダーに入った状態（①＋②）
        </h2>
        <div className="flex w-[390px] items-center space-x-2 border border-dashed border-mirai-border bg-white px-4 py-3">
          <Image src="/img/logo.svg" alt="ロゴ" width={42} height={36} />
          <Image
            src="/img/service-logo.svg"
            alt="サービスロゴ"
            width={115}
            height={21}
          />
        </div>
        <p className="text-xs text-mirai-text-secondary">
          スマホ幅（390px）での見え方です。
        </p>
      </section>

      {slots.map((slot) => (
        <section key={slot.label} className="space-y-2">
          <h2 className="text-lg font-bold text-mirai-text">{slot.label}</h2>
          <p className="text-sm text-mirai-text-secondary">
            ファイル：{slot.file} ／ 場所：{slot.where}
          </p>
          <div
            className="inline-block border border-dashed border-mirai-border bg-white"
            style={{ width: slot.width, height: slot.height }}
          >
            <Image
              src={slot.src}
              alt={slot.label}
              width={slot.width}
              height={slot.height}
              unoptimized
              loading="eager"
            />
          </div>
        </section>
      ))}
    </main>
  );
}
