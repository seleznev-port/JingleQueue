const NICKNAME_STORAGE_KEY = 'jinglequeue.guest.nickname';
const MAX_NICKNAME_LENGTH = 20;

export function getNickname(): string | null {
  const value = localStorage.getItem(NICKNAME_STORAGE_KEY);
  return value && value.trim() ? value.trim() : null;
}

export function saveNickname(nickname: string): boolean {
  const trimmed = nickname.trim().slice(0, MAX_NICKNAME_LENGTH);
  if (!trimmed) return false;
  localStorage.setItem(NICKNAME_STORAGE_KEY, trimmed);
  return true;
}

export function clearNickname(): void {
  localStorage.removeItem(NICKNAME_STORAGE_KEY);
}
