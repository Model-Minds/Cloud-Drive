create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  file_name text not null,
  file_path text not null,
  file_type text not null,
  file_size bigint not null,
  created_at timestamptz not null default now()
);

alter table public.photos enable row level security;

drop policy if exists "Users can read own photos" on public.photos;
create policy "Users can read own photos"
on public.photos for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own photos" on public.photos;
create policy "Users can insert own photos"
on public.photos for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own photos" on public.photos;
create policy "Users can update own photos"
on public.photos for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own photos" on public.photos;
create policy "Users can delete own photos"
on public.photos for delete
to authenticated
using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists "Users can view own photo files" on storage.objects;
create policy "Users can view own photo files"
on storage.objects for select
to authenticated
using (
  bucket_id = 'photos'
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can upload own photo files" on storage.objects;
create policy "Users can upload own photo files"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'photos'
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

drop policy if exists "Users can delete own photo files" on storage.objects;
create policy "Users can delete own photo files"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'photos'
  and (select auth.uid())::text = (storage.foldername(name))[1]
);
