-- 保存した画像を base64 で取り出す（bytea を PostgREST 互換の JSON 経由で扱うため）。
-- アプリ（サーバー側）からのみ呼ぶ。
create or replace function public.get_file_object(p_bucket text, p_name text)
returns json
language sql
stable
as $$
  select json_build_object(
    'content_type', content_type,
    'data_base64', encode(data, 'base64')
  )
  from public.file_objects
  where bucket = p_bucket and name = p_name
$$;

revoke execute on function public.get_file_object(text, text) from public;
revoke execute on function public.get_file_object(text, text) from anon;
revoke execute on function public.get_file_object(text, text) from authenticated;
grant execute on function public.get_file_object(text, text) to service_role;
