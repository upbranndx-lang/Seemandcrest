-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Product SEO fields used by the admin product form and the store product page.

alter table products add column if not exists sku text not null default '';
alter table products add column if not exists description text not null default '';
alter table products add column if not exists seo_title text not null default '';
alter table products add column if not exists seo_description text not null default '';
alter table products add column if not exists seo_keywords text not null default '';
alter table products add column if not exists image_alt text not null default '';
alter table products add column if not exists og_title text not null default '';
alter table products add column if not exists og_description text not null default '';
alter table products add column if not exists image_alts jsonb not null default '{}'::jsonb;
alter table products add column if not exists brand text not null default '';
alter table products add column if not exists gtin text not null default '';
alter table products add column if not exists mpn text not null default '';
alter table products add column if not exists schema_json text not null default '';
alter table products add column if not exists features text not null default '';
alter table products add column if not exists faqs jsonb not null default '[]'::jsonb;
