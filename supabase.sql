-- À coller une fois dans Supabase : SQL Editor, puis Run.
create table public.quete (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null,
  rev bigint not null default 1
);

-- Chacun ne voit et ne modifie que sa propre ligne.
alter table public.quete enable row level security;
revoke all on public.quete from anon, authenticated;
grant select, insert, update on public.quete to authenticated;

create policy "lire sa quete" on public.quete for select to authenticated using ((select auth.uid()) = user_id);
create policy "creer sa quete" on public.quete for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "modifier sa quete" on public.quete for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
