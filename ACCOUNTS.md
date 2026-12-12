# Accounts and sync (Supabase, free tier)

1. Create a free project at https://supabase.com (any name, e.g. matex; pick an EU region).
2. In the project: SQL Editor, run:

```sql
create table public.progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
create policy "own row: read"   on public.progress for select using (auth.uid() = user_id);
create policy "own row: insert" on public.progress for insert with check (auth.uid() = user_id);
create policy "own row: update" on public.progress for update using (auth.uid() = user_id);
create policy "own row: delete" on public.progress for delete using (auth.uid() = user_id);
```

3. Authentication, URL Configuration: set Site URL to https://blumerluka.github.io/matex/ and add it to Redirect URLs.
4. Project Settings, API: copy the Project URL and the anon public key into `src/config.js`, commit and push.
