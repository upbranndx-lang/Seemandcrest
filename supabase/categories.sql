-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Store categories used by the admin Categories tab and the category pages.

create table if not exists categories (
  path text primary key,
  slug text not null,
  parent_path text references categories(path) on delete restrict,
  name text not null,
  short text not null default '',
  intro text not null default '',
  content text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  seo_keywords text not null default '',
  og_title text not null default '',
  og_description text not null default '',
  schema_json text not null default '',
  image text not null default '',
  image_alt text not null default '',
  style text not null default 'varsity',
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists categories_parent_idx on categories (parent_path, sort, name);
create index if not exists categories_active_idx on categories (active, sort);

alter table categories enable row level security;
revoke all on table categories from anon, authenticated;
