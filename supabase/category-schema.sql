-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Adds the category schema field used by Admin → Categories.

alter table categories add column if not exists schema_json text not null default '';
