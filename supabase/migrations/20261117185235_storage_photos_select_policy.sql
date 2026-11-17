-- storage.remove() deletes with RETURNING, so it needs a SELECT policy as well
-- as DELETE. Without one, remove() matches zero rows and silently deletes
-- nothing. Public URLs are unaffected: the bucket is public and those reads
-- don't go through RLS. This only lets users see objects in their own folder.
drop policy if exists "Users read own photos" on storage.objects;
create policy "Users read own photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
