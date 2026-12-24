-- 会期ごとに「過去の議会」ページ上部の画像を入れ替えられるようにする。
-- NULL のときは、会期名を重ねた画像を自動で作って表示する。
alter table diet_sessions add column if not exists hero_image_url text;

comment on column diet_sessions.hero_image_url is
  '過去の議会ページ上部の画像URL。NULLなら会期名入りの画像を自動生成する';
