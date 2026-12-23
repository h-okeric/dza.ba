-- ============================================================================
-- dza.ba — Supabase Storage Buckets & Owner-Scoped RLS Policies
-- Migration: 202612230002_storage_buckets.sql
-- Target: Supabase Storage (EU Central - Frankfurt)
--
-- Buckets:
--   - listing-images (public read, <= 1 MiB, WebP/JPEG/PNG)
--   - avatars        (public read, <= 512 KiB, WebP/JPEG/PNG)
--
-- Folder convention:
--   - listing-images/{user_id}/{listing_id}/{uuid}.webp
--   - avatars/{user_id}/{uuid}.webp
-- ============================================================================

-- 1. Create or update storage buckets idempotently
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'listing-images',
    'listing-images',
    true,
    1048576, -- 1 MiB
    array['image/webp', 'image/jpeg', 'image/png']
  ),
  (
    'avatars',
    'avatars',
    true,
    524288, -- 512 KiB
    array['image/webp', 'image/jpeg', 'image/png']
  )
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 2. Storage object RLS policies (strictly owner-scoped for write operations)

-- Public read access for listing images and avatars
drop policy if exists "dza_storage_select_public" on storage.objects;
create policy "dza_storage_select_public"
  on storage.objects
  for select
  using (bucket_id in ('listing-images', 'avatars'));

-- Authenticated users can upload only inside their own {user_id}/... prefix
drop policy if exists "dza_storage_insert_own_folder" on storage.objects;
create policy "dza_storage_insert_own_folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id in ('listing-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Authenticated users can update only files inside their own {user_id}/... prefix
drop policy if exists "dza_storage_update_own_folder" on storage.objects;
create policy "dza_storage_update_own_folder"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id in ('listing-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('listing-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Authenticated users can delete only files inside their own {user_id}/... prefix
drop policy if exists "dza_storage_delete_own_folder" on storage.objects;
create policy "dza_storage_delete_own_folder"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id in ('listing-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
