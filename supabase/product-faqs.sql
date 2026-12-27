-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Product FAQs shown on the product page and edited in admin.

alter table products add column if not exists faqs jsonb not null default '[]'::jsonb;
