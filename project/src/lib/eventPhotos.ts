import { supabase } from './supabase';

export const MAX_PHOTOS = 300;
// Keep a complete JSON broadcast well below the 256 KB free-plan limit.
export const MAX_PHOTO_DATA = 150_000;
const KEY = 'jingle.photos.host.v1';
export const photoKeyValid = (value: string | null): value is string =>
  typeof value === 'string' && /^[a-f0-9]{48}$/.test(value);

export function hostPhotoKey(): string {
  try {
    const saved = localStorage.getItem(KEY);
    if (photoKeyValid(saved)) return saved;
  } catch { /* temporary event key */ }
  const id = Array.from(crypto.getRandomValues(new Uint8Array(24)), n => n.toString(16).padStart(2, '0')).join('');
  try { localStorage.setItem(KEY, id); } catch { /* no persistent key */ }
  return id;
}

export function guestPhotoKey(): string | null {
  const key = new URLSearchParams(location.hash.slice(1)).get('photos');
  return photoKeyValid(key) ? key : null;
}

export function guestPhotoPath(key: string) {
  return '/join#photos=' + key;
}

export interface EventPhoto {
  id: string;
  data: string;
  name: string;
  created: number;
}
export function parsePhoto(value: unknown): EventPhoto | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as Record<string, unknown>;
  if (typeof p.id !== 'string' || !/^[a-f0-9-]{36}$/.test(p.id) ||
      typeof p.data !== 'string' || p.data.length > MAX_PHOTO_DATA ||
      !/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(p.data) ||
      typeof p.name !== 'string') return null;
  return { id: p.id, data: p.data, name: p.name.trim().slice(0, 20) || 'Гость', created: Date.now() };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('jingle-event-photos-v1', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('events');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readPhotos(key: string): Promise<EventPhoto[]> {
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('events').objectStore('events').get(key);
      request.onsuccess = () => resolve(Array.isArray(request.result) ? request.result.slice(0, MAX_PHOTOS) : []);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

export async function writePhotos(key: string, photos: EventPhoto[]): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('events', 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
      tx.objectStore('events').put(photos, key);
    });
  } finally { db.close(); }
}

// Re-encode on the phone: resize, strip EXIF/location metadata and avoid
// transferring originals. Unsupported formats are rejected cleanly.
export async function compressPhoto(file: File): Promise<string> {
  if (file.size > 30 * 1024 * 1024 || !/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type)) {
    throw new Error('Выберите фото JPG, PNG или WebP до 30 МБ.');
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth * img.naturalHeight > 80_000_000) {
      throw new Error('Не удалось обработать размер фото.');
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Браузер не поддерживает обработку фото.');
    for (const [size, quality] of [[1440, .83], [1280, .75], [1120, .68], [960, .60], [720, .55]]) {
      const scale = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.fillStyle = '#171717';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', quality);
      if (data.length <= MAX_PHOTO_DATA) return data;
    }
    throw new Error('Фото слишком большое после сжатия.');
  } finally { URL.revokeObjectURL(url); }
}

export function photoChannel(key: string) {
  return supabase.channel('jingle-photo-v1-' + key, { config: { broadcast: { ack: true, self: false } } });
}

export async function sendEventPhoto(key: string, photo: EventPhoto): Promise<void> {
  if (!photoKeyValid(key) || !parsePhoto(photo)) throw new Error('Не удалось подготовить фото.');
  const channel = photoChannel(key);
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      let sent = false;
      timeout = setTimeout(() => reject(new Error('Ведущий не подтвердил получение. Проверьте, что экран вечеринки открыт, и повторите.')), 15000);
      channel.on('broadcast', { event: 'photo-ack' }, ({ payload }) => {
        if (payload?.id !== photo.id) return;
        if (payload.ok === true) resolve();
        else reject(new Error(typeof payload.message === 'string' ? payload.message : 'Ведущий не принял фото.'));
      }).subscribe(status => {
        if (status === 'SUBSCRIBED' && !sent) {
          sent = true;
          void channel.send({ type: 'broadcast', event: 'photo-upload', payload: photo })
            .then(result => { if (result !== 'ok') reject(new Error('Не удалось отправить фото.')); })
            .catch(reject);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          reject(new Error('Нет соединения с фотогалереей.'));
        }
      });
    });
  } finally {
    clearTimeout(timeout);
    void supabase.removeChannel(channel);
  }
}
