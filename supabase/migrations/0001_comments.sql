-- IELTS YouTube Lab — anonymous, append-only comments.
-- Run this once in the Supabase SQL Editor (or with `supabase db push`).
-- Row Level Security allows anyone to read and insert, but never update or delete.

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  thread_id text not null,
  author text not null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint comments_thread_id_format check (thread_id ~ '^[A-Za-z0-9:_-]{1,120}$'),
  constraint comments_author_length check (char_length(author) between 1 and 60),
  constraint comments_body_length check (char_length(body) between 1 and 1000)
);

create index if not exists comments_thread_created_idx
  on public.comments (thread_id, created_at);

alter table public.comments enable row level security;

drop policy if exists "comments are public to read" on public.comments;
create policy "comments are public to read"
  on public.comments for select
  to anon, authenticated
  using (true);

drop policy if exists "anyone can post a comment" on public.comments;
create policy "anyone can post a comment"
  on public.comments for insert
  to anon, authenticated
  with check (
    char_length(author) between 1 and 60
    and char_length(body) between 1 and 1000
    and thread_id ~ '^[A-Za-z0-9:_-]{1,120}$'
  );

grant select, insert on public.comments to anon, authenticated;
