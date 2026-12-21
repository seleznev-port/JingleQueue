/*
# Allow the host screen to delete finished songs

1. Modified Tables
- `songs` — no schema changes; security rules only.

2. Security changes
- Grant DELETE on `songs` TO anon, authenticated.
- Add DELETE policy "Guests can remove finished songs" (USING (true), scoped to anon + authenticated).
  This is required so the party screen (which runs unauthenticated by design, no server functions)
  can remove a song from the shared public queue when its video finishes or the host presses Next.
  The queue is intentionally public/shared party data; anyone with the party link can already
  read it and add to it. Deletion is only ever triggered by playback events on the host screen,
  and rows reappear on rebuild since this is a live queue.
- No other policies are changed: SELECT and INSERT policies remain as before.

3. Important notes
- Idempotent: DROP POLICY IF EXISTS before CREATE.
- Existing columns, grants, and SELECT/INSERT policies are untouched.
*/

GRANT DELETE ON public.songs TO anon, authenticated;

DROP POLICY IF EXISTS "Guests can remove finished songs" ON public.songs;
CREATE POLICY "Guests can remove finished songs"
ON public.songs FOR DELETE
TO anon, authenticated
USING (true);
