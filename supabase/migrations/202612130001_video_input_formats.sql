begin;
-- Incoming clips remain private. Only validated/normalized MP4 reaches the public bucket.
update storage.buckets
set allowed_mime_types = array['video/mp4', 'application/octet-stream']
where id = 'gift-video-uploads';
commit;
