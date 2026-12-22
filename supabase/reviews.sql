-- Run this in Supabase: SQL Editor -> New query -> paste this file -> Run
-- Customer reviews shown on the homepage and /reviews.

create table if not exists reviews (
  id bigint generated always as identity primary key,
  slug text unique not null,
  name text not null,
  initials text not null,
  country text not null default '',
  rating int not null check (rating between 1 and 5),
  quote text not null,
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz default now()
);

alter table reviews enable row level security;

drop policy if exists "public read active reviews" on reviews;
create policy "public read active reviews" on reviews for select using (active);

create index if not exists reviews_sort_idx on reviews (sort, id);

insert into reviews (slug, name, initials, country, rating, quote, sort, active) values
('ayesha-k', 'Ayesha K.', 'AK', 'Pakistan', 5, 'The design lab made the colors easy to set, and the total stayed clear before I ordered.', 1, true),
('daniel-r', 'Daniel R.', 'DR', 'United States', 5, 'I ordered one letterman for myself. No minimum, and a proof before they cut.', 2, true),
('hina-m', 'Hina M.', 'HM', 'United Arab Emirates', 5, 'Chenille letters and the name on the chest came out clean.', 3, true),
('omar-s', 'Omar S.', 'OS', 'Canada', 5, 'We ordered a matching set for the team, with names and numbers on each jacket.', 4, true),
('sara-l', 'Sara L.', 'SL', 'United Kingdom', 4, 'The size guide helped. The jacket fit the way the chart said.', 5, true),
('bilal-a', 'Bilal A.', 'BA', 'Pakistan', 5, 'I wanted vegan sleeves, and the finished jacket matched the preview I approved.', 6, true),
('noor-f', 'Noor F.', 'NF', 'Saudi Arabia', 5, 'They stitched the sleeve design I approved, and the letters sit straight.', 7, true),
('james-p', 'James P.', 'JP', 'Australia', 4, 'Production took the time they stated, and the jacket arrived packed well.', 8, true),
('maya-t', 'Maya T.', 'MT', 'Germany', 5, 'I came back for a second jacket. Same builder, same clear price.', 9, true)
on conflict (slug) do nothing;
