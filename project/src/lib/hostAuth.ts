// Display gate only. Database permissions are enforced independently by Supabase.
const key = 'jinglequeue.host.open';

export function isHostUnlocked(): boolean {
  return sessionStorage.getItem(key) === 'yes';
}

export async function unlockHost(pin: string): Promise<boolean> {
  const response = await fetch('/.netlify/functions/host', {
    method: 'POST', body: pin.trim(), signal: AbortSignal.timeout(10000)
  });
  if (response.status === 403) return false;
  if (response.status !== 204) throw new Error('Host check unavailable');
  sessionStorage.setItem(key, 'yes');
  return true;
}

export function lockHost(): void {
  sessionStorage.removeItem(key);
}
