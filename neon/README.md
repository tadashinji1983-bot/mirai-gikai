# Neon（PostgreSQL）への設計図の流し方

```bash
DATABASE_URL="postgresql://…（Neon の接続文字列）" pnpm neon:migrate
```

- `neon/bootstrap.sql` … Supabase 専用の部品（`extensions` / `auth` / `storage` スキーマ、`anon` / `authenticated` / `service_role` ロール）の最小版を作る。何度流しても安全。
- `supabase/migrations/*.sql` … 本家と同じ設計図。書き換えない（本家の更新を取り込みやすくするため）。
- 流し済みの設計図は `public._neon_migrations` に記録され、2回目以降は新しいものだけ流す。
- 接続文字列は秘密情報。チャットや Git に貼らず、環境変数だけで渡す。

全体の手順は `docs/20261213_0130_Neon版セットアップ手順.md` を参照。
