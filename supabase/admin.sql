-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Lets the admin panel mark an order as cancelled. Safe to run more than once.

alter table orders drop constraint if exists orders_status_check;
alter table orders add constraint orders_status_check
  check (status in ('new', 'confirmed', 'in_production', 'shipped', 'delivered', 'cancelled'));
