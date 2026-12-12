-- Matex notes: friends leave notes, the owner approves them with a password,
-- and a GitHub Action turns approved notes into changes (see .github/workflows/matex-notes.yml).
-- Run once in the Supabase SQL Editor.

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author text not null check (char_length(author) between 1 and 40),
  body text not null check (char_length(body) between 3 and 2000),
  status text not null default 'new' check (status in ('new', 'approved', 'working', 'done', 'rejected', 'failed')),
  result text
);
alter table public.notes enable row level security;

-- Owner and the update password live in a schema the API cannot read.
create schema if not exists matex_private;
revoke all on schema matex_private from public, anon, authenticated;
create table if not exists matex_private.owner (
  only_one boolean primary key default true check (only_one),
  user_id uuid not null,
  pw_hash text not null
);

create or replace function public.matex_is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from matex_private.owner o where o.user_id = auth.uid());
$$;

create or replace function public.matex_owner_exists() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from matex_private.owner);
$$;

-- The first signed-in person to call this becomes the owner and sets the update password.
create or replace function public.matex_claim_owner(pw text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if char_length(pw) < 8 then raise exception 'Use at least 8 characters'; end if;
  if exists (select 1 from matex_private.owner) then raise exception 'There is already an owner'; end if;
  insert into matex_private.owner (user_id, pw_hash) values (auth.uid(), extensions.crypt(pw, extensions.gen_salt('bf')));
  return true;
end $$;

-- Owner only, with the update password: queue notes for the update robot.
create or replace function public.matex_approve_notes(ids uuid[], pw text) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not exists (select 1 from matex_private.owner o where o.user_id = auth.uid() and o.pw_hash = extensions.crypt(pw, o.pw_hash)) then
    raise exception 'Wrong password';
  end if;
  update public.notes set status = 'approved', updated_at = now(), result = null
    where id = any(ids) and status in ('new', 'failed', 'rejected');
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.matex_reject_note(note uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.matex_is_owner() then raise exception 'Owner only'; end if;
  update public.notes set status = 'rejected', updated_at = now() where id = note and status in ('new', 'failed');
end $$;

drop policy if exists "notes: insert own" on public.notes;
drop policy if exists "notes: read own or owner" on public.notes;
drop policy if exists "notes: delete own new" on public.notes;
create policy "notes: insert own" on public.notes for insert to authenticated
  with check (user_id = auth.uid() and status = 'new' and result is null);
create policy "notes: read own or owner" on public.notes for select to authenticated
  using (user_id = auth.uid() or public.matex_is_owner());
create policy "notes: delete own new" on public.notes for delete to authenticated
  using (user_id = auth.uid() and status = 'new');
grant select, insert, delete on public.notes to authenticated;
grant execute on function public.matex_is_owner, public.matex_owner_exists, public.matex_claim_owner, public.matex_approve_notes, public.matex_reject_note to authenticated;
revoke execute on function public.matex_claim_owner, public.matex_approve_notes, public.matex_reject_note from anon, public;
