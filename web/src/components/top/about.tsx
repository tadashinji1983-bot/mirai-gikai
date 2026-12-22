export function About() {
  return (
    <div className="py-10">
      <div className="flex flex-col gap-4">
        {/* ヘッダー */}
        <div className="flex flex-col gap-4">
          <h2 className="text-[32px] font-bold leading-none text-primary-accent">
            このサイトについて
          </h2>
        </div>

        {/* コンテンツ */}
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-bold leading-[43.2px]">
              中山町議会での議論を
              <br />
              できる限りわかりやすく
            </h3>
            <p className="text-[15px] leading-[28px] text-black">
              みらい議会＠中山町は、中山町議会で今どんな議案が検討されているか、わかりやすく伝えるプラットフォームです。町民の意見を町政に届けることを目指して、継続的にアップデートしていきます。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
