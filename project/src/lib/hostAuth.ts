const PIN_STORAGE_KEY = 'jinglequeue.host.pin';
const HOST_PIN = '31415';

export function isHostUnlocked(): boolean {
  return sessionStorage.getItem(PIN_STORAGE_KEY) === HOST_PIN;
}

export function unlockHost(pin: string): boolean {
  if (pin.trim() === HOST_PIN) {
    sessionStorage.setItem(PIN_STORAGE_KEY, HOST_PIN);
    return true;
  }
  return false;
}

export function lockHost(): void {
  sessionStorage.removeItem(PIN_STORAGE_KEY);
}
