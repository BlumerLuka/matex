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
grant select, insert, update, delete on public.progress to authenticated;
```

3. Authentication, URL Configuration: set Site URL to https://blumerluka.github.io/matex/ and add https://blumerluka.github.io/matex/** to Redirect URLs.
4. Project Settings, API: copy the Project URL and the publishable key into `src/config.js`, commit and push.

Live setup (Dec 2026): project `matex` in BlumerLuka's Org, region eu-central-1, ref giqoalpsnvgloitkdyns.

## Hosting
Main address: https://matex-chess.pages.dev (Cloudflare Pages project `matex-chess`, builds `npm run build` to `dist` on every push to main). GitHub Pages (https://blumerluka.github.io/matex/) still deploys too. Supabase Site URL = https://matex-chess.pages.dev/, redirect URLs allow both sites (`/**`).
