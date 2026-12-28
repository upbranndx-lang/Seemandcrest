-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Adds the category card image used on parent category pages and Admin → Categories.

alter table categories add column if not exists image text not null default '';
alter table categories add column if not exists image_alt text not null default '';
