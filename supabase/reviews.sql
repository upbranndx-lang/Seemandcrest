-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Customer reviews are private until approved. The API handles all reads and writes.

create table if not exists reviews (
  id bigint generated always as identity primary key,
  slug text unique not null,
  name text not null,
  initials text not null,
  country text not null default '',
  rating int not null check (rating between 1 and 5),
  quote text not null,
  sort int not null default 0,
  active boolean not null default false,
  product_slug text,
  product_name text not null default '',
  created_at timestamptz default now()
);

alter table reviews enable row level security;

drop policy if exists "public read active reviews" on reviews;
revoke all on table reviews from anon, authenticated;

alter table reviews add column if not exists product_slug text;
alter table reviews add column if not exists product_name text not null default '';
alter table reviews add column if not exists email text;
alter table reviews add column if not exists image_path text;
alter table reviews add column if not exists moderated_at timestamptz;
alter table reviews alter column active set default false;
create index if not exists reviews_sort_idx on reviews (sort, id);
create index if not exists reviews_product_idx on reviews (product_slug, active, created_at desc);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('review-photos', 'review-photos', false, 3145728, array['image/webp'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
