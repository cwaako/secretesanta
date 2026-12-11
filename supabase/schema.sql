-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run again.

create table if not exists public.responses (
  id          uuid primary key default gen_random_uuid(),
  email       text unique,                   -- one response per signed-in email
  name        text not null check (char_length(name) between 1 and 60),
  name_key    text not null,
  choice      text not null check (choice in ('in', 'out')),
  wish        text check (char_length(wish) <= 200),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Upgrades a table made by the earlier version of this file
alter table public.responses add column if not exists email text;
alter table public.responses drop constraint if exists responses_name_key_key;
create unique index if not exists responses_email_unique on public.responses (email);

create table if not exists public.roster (
  id     int primary key default 1 check (id = 1),
  names  text not null default ''
);

-- Lock both tables: with no policies, only the site's server can read or write them.
alter table public.responses enable row level security;
alter table public.roster    enable row level security;
