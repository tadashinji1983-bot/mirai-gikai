-- 議会だよりの取り込みで「管理画面で直した文章」を守るための項目。
--
-- content_edited_at: 管理画面で文章を変えて保存したときだけ記録する日時（直していなければ null）。
--   取り込みは、これが入っている文章は残し、null の文章は新しい内容で上書きする。
-- session_articles.is_review_completed: 「内容を確認しました」のチェック（議案と同じ）。
--   取り込みで上書きしたときは false に戻す。
alter table bill_contents
  add column if not exists content_edited_at timestamptz;

alter table session_articles
  add column if not exists content_edited_at timestamptz,
  add column if not exists is_review_completed boolean not null default false;
