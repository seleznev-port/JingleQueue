/*
# Create songs table for the JingleQueue party queue

1. New Tables
- `songs` — the shared, public party music queue.
  - `id` (uuid, primary key, auto-generated via gen_random_uuid())
  - `youtube_id` (text, NOT NULL) — the YouTube video id of the requested song
  - `title` (text, NOT NULL) — song title
  - `artist` (text, nullable) — artist name
  - `thumbnail_url` (text, nullable) — artwork/thumbnail image URL
  - `added_by` (text, nullable) — display name of the guest who added the song
  - `created_at` (timestamptz, NOT NULL, auto-generated via now())
  - `position` (integer, NOT NULL) — ordering position in the queue
  - `status` (text, NOT NULL, default 'queued') — queue lifecycle state (e.g. 'queued', 'played')

2. Indexes
- `songs_position_idx` on `position` for fast queue ordering.

3. Security
- Enable Row Level Security (RLS) on `songs`.
- This app intentionally has NO sign-in: guests act as the `anon` role.
- Grants (Data API access):
  - SELECT on `songs` TO anon, authenticated — anyone can read the public queue.
  - INSERT on `songs` TO anon, authenticated — guests can add songs without authentication.
  - Column-restricted INSERT on (youtube_id, title, artist, thumbnail_url, added_by, position, status) so guests cannot control columns beyond what the form submits (id and created_at are always server-generated).
  - No UPDATE or DELETE granted to anon/authenticated — guests cannot modify or remove existing songs.
- Policies (all scoped TO anon, authenticated):
  - "Anyone can view the queue" — SELECT USING (true): the queue is intentionally public/shared party data.
  - "Anyone can add a song" — INSERT WITH CHECK (true): guests add songs without signing in.
  - No UPDATE policy and no DELETE policy are created, so those verbs are denied by default under RLS.

4. Important notes
- No demo/seed rows are inserted; the production table starts empty.
- The table is safe to re-run (IF NOT EXISTS / DROP POLICY IF EXISTS) for idempotent rebuilds.
- service_role is NOT granted here: no edge function reads this table yet. Grant it in the migration that introduces such a function.
*/

CREATE TABLE IF NOT EXISTS songs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_id text NOT NULL,
  title text NOT NULL,
  artist text,
  thumbnail_url text,
  added_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  position integer NOT NULL,
  status text NOT NULL DEFAULT 'queued'
);

CREATE INDEX IF NOT EXISTS songs_position_idx ON songs (position);

ALTER TABLE songs ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON songs TO anon, authenticated;
GRANT INSERT (youtube_id, title, artist, thumbnail_url, added_by, position, status) ON songs TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view the queue" ON songs;
CREATE POLICY "Anyone can view the queue"
ON songs FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can add a song" ON songs;
CREATE POLICY "Anyone can add a song"
ON songs FOR INSERT
TO anon, authenticated
WITH CHECK (true);
