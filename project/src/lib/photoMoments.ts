export const MOMENT_VISIBLE_MS = 12_000;
export const MOMENT_PAUSE_MS = 30_000;

// Frames run left, above the player, right. Every third frame is a collage.
// Advancing by the number of pictures actually shown keeps the whole album in rotation.
export function photoMoment(frame: number, count: number) {
  const position = (['left', 'center', 'right'] as const)[frame % 3];
  const collage = count >= 3 && frame % 3 === 2;
  const start = count >= 3 ? Math.floor(frame / 3) * 5 + frame % 3 : frame;
  const indices = count > 0
    ? Array.from({ length: collage ? 3 : 1 }, (_, i) => (start + i) % count)
    : [];
  return { position, collage, indices };
}

export function startPhotoMoments(
  onFrame: (frame: number | null) => void,
  timers: { set: (fn: () => void, ms: number) => number; clear: (id: number) => void },
) {
  let timer: number | undefined;
  let next = 0;
  let stopped = false;
  const show = () => {
    if (stopped) return;
    onFrame(next++);
    timer = timers.set(() => {
      if (stopped) return;
      onFrame(null);
      timer = timers.set(show, MOMENT_PAUSE_MS);
    }, MOMENT_VISIBLE_MS);
  };
  show();
  return () => {
    stopped = true;
    if (timer !== undefined) timers.clear(timer);
  };
}
