export function validDuration(value: unknown): number | null {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 1 &&
    value <= 2147483647
    ? Math.floor(value)
    : null;
}

export function parseIsoDuration(value: unknown): number | null {
  if (typeof value !== 'string') return null;

  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value);

  if (!match) return null;

  const [, days, hours, minutes, seconds] = match;

  return validDuration(
    Number(days || 0) * 86400 +
    Number(hours || 0) * 3600 +
    Number(minutes || 0) * 60 +
    Number(seconds || 0)
  );
}

export function formatClock(value: number): string {
  const seconds = Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : 0;

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const tail = String(seconds % 60).padStart(2, '0');

  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${tail}`
    : `${minutes}:${tail}`;
}

export function formatDuration(
  value: number | null | undefined
): string {
  const seconds = validDuration(value);

  return seconds === null ? '—' : formatClock(seconds);
}