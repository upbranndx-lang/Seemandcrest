-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Adds the original (crossed-out) price for products on discount. Customers pay products.price.

alter table products add column if not exists compare_at_price int;
notify pgrst, 'reload schema';
