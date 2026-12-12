-- Neon 用の「受け皿」。何度流しても安全（冪等）。
--
-- supabase/migrations は Supabase 専用の部品（extensions / auth / storage スキーマ、
-- anon / authenticated / service_role ロール）を前提に書かれている。
-- 本家の更新を取り込みやすくするため、マイグレーション本体は書き換えず、
-- Neon 側にこれらの部品の最小版を先に用意する。

-- ロール（RLS のポリシー・GRANT/REVOKE が参照する）
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin;
  end if;
end
$$;

-- uuid-ossp の置き場（マイグレーションが `with schema extensions` で作成する）
create schema if not exists extensions;

-- 運営者アカウント（メール＋パスワード）。Supabase の auth.users と同じ列名にして
-- 既存の外部キー・関数（get_admin_users 等）をそのまま使えるようにする。
create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  encrypted_password text,
  raw_app_meta_data jsonb not null default '{}'::jsonb,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_sign_in_at timestamptz
);

-- Supabase の auth.uid() 互換。Neon ではアプリ側で認可するため常に NULL。
create or replace function auth.uid() returns uuid
language sql stable as $$ select null::uuid $$;

create or replace function auth.role() returns text
language sql stable as $$ select null::text $$;

-- 画像置き場の互換スキーマ。実ファイルの保管先は別途（Vercel Blob 等）。
create schema if not exists storage;

create table if not exists storage.buckets (
  id text primary key,
  name text not null unique,
  public boolean not null default false
);

create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text,
  created_at timestamptz not null default now()
);
alter table storage.objects enable row level security;
