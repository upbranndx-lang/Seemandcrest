-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Safe to rerun. The API publishes an allowlist of fields, never email or the storage path.
begin;

alter table reviews add column if not exists product_slug text;
alter table reviews add column if not exists product_name text not null default '';
alter table reviews add column if not exists email text;
alter table reviews add column if not exists image_path text;
alter table reviews add column if not exists moderated_at timestamptz;
alter table reviews alter column active set default false;

-- The old SELECT policy exposed every column on approved rows through PostgREST.
alter table reviews enable row level security;
drop policy if exists "public read active reviews" on reviews;
revoke all on table reviews from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', false, 3145728, array['image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create index if not exists reviews_product_idx on reviews (product_slug, active, created_at desc);

-- Old admin-written reviews stay in the table so they can be deleted, but they leave the store.
update reviews
set active = false
where product_slug is null or btrim(product_slug) = '';

commit;
