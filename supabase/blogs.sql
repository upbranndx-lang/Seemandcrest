-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Blog posts used by the admin Blogs tab and the public /blogs pages.

create table if not exists blogs (
  slug text primary key,
  title text not null,
  excerpt text not null default '',
  image text not null default '',
  image_alt text not null default '',
  featured boolean not null default false,
  published boolean not null default true,
  sort int not null default 0,
  sections jsonb not null default '[]'::jsonb,
  links jsonb not null default '[]'::jsonb,
  seo_title text not null default '',
  seo_description text not null default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists blogs_published_idx on blogs (published, featured, sort);

alter table blogs enable row level security;
revoke all on table blogs from anon, authenticated;
