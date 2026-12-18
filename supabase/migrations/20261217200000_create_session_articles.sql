-- 会期ごとの「議会だより記事」（常任委員会・特別委員会の報告、一般質問、特集など）。
-- 議案以外の議会だよりの内容を、Markdown で載せる。
create table if not exists session_articles (
  id uuid primary key default gen_random_uuid(),
  diet_session_id uuid not null references diet_sessions(id) on delete cascade,
  -- 会期の中で一意な識別子（再登録のときに同じ記事を見つけるため）
  slug text not null,
  -- 記事の種類（diary / committee / training / general_question / petition / feature / guide / other）
  kind text not null default 'other',
  title text not null,
  summary text,
  content text not null,
  -- 出典のページ（例: P16〜P17）
  source_pages text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (diet_session_id, slug)
);

create index if not exists idx_session_articles_session
  on session_articles (diet_session_id, sort_order);

alter table session_articles enable row level security;
