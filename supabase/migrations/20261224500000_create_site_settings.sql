-- 管理画面で編集できるサイトの文章・リンク（サイト名、説明文、運営者情報など）。
-- 行が無い項目は、コード側の既定値を使う。
create table if not exists site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table site_settings enable row level security;
