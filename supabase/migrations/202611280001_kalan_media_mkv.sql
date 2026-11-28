-- Add Matroska video uploads to KALAN Media without changing the existing 50 MB limit.
alter table public.media_items
  drop constraint if exists media_items_mime_type_check;

alter table public.media_items
  add constraint media_items_mime_type_check
  check (mime_type in ('audio/mpeg', 'audio/mp4', 'video/mp4', 'video/x-matroska'));

update storage.buckets
set allowed_mime_types = array['audio/mpeg', 'audio/mp4', 'video/mp4', 'video/x-matroska']
where id = 'kalan-media';
