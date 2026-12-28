-- OPTIONAL: the current frontend uses the legacy schema and does not require this migration.
-- Do not apply solely to enable the mixed queue.
-- Existing YouTube rows and permissions remain intact.
BEGIN;

ALTER TABLE public.songs
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'youtube',
  ADD COLUMN IF NOT EXISTS yandex_id text,
  ADD COLUMN IF NOT EXISTS yandex_url text,
  ADD COLUMN IF NOT EXISTS duration_seconds integer;

ALTER TABLE public.songs ALTER COLUMN youtube_id DROP NOT NULL;

ALTER TABLE public.songs DROP CONSTRAINT IF EXISTS songs_source_identity_check;
ALTER TABLE public.songs ADD CONSTRAINT songs_source_identity_check CHECK (
  (source = 'youtube' AND youtube_id IS NOT NULL AND yandex_id IS NULL AND yandex_url IS NULL)
  OR
  (source = 'yandex' AND youtube_id IS NULL AND yandex_id IS NOT NULL AND yandex_id <> '' AND yandex_url IS NOT NULL)
);
ALTER TABLE public.songs DROP CONSTRAINT IF EXISTS songs_duration_seconds_check;
ALTER TABLE public.songs ADD CONSTRAINT songs_duration_seconds_check CHECK (duration_seconds IS NULL OR duration_seconds >= 0);

CREATE UNIQUE INDEX IF NOT EXISTS songs_queued_yandex_id_idx
  ON public.songs(yandex_id) WHERE source = 'yandex' AND status = 'queued';

GRANT INSERT (source, yandex_id, yandex_url, duration_seconds)
  ON public.songs TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
