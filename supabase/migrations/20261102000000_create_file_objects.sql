-- Neon 直結構成で、Supabase Storage の代わりに画像を保存する場所。
-- サムネイル（5MB 以下）が対象。公開側アプリの /api/files/<bucket>/<name> から配信する。
-- Supabase 構成では使われない（作られるだけで無害）。
create table if not exists file_objects (
  bucket text not null,
  name text not null,
  content_type text not null,
  data bytea not null,
  created_at timestamptz not null default now(),
  primary key (bucket, name)
);

alter table file_objects enable row level security;
