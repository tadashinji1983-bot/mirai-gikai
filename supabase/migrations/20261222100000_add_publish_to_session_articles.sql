-- 議会だより記事に、公開の切り替え（下書き／公開中）と「注目」を追加する。
-- すでに登録済みの記事は、これまでどおり公開されたままにする。
alter table session_articles
  add column if not exists publish_status text not null default 'draft'
    check (publish_status in ('draft', 'published')),
  add column if not exists is_featured boolean not null default false;

update session_articles set publish_status = 'published';

create index if not exists idx_session_articles_publish
  on session_articles (diet_session_id, publish_status, is_featured);
