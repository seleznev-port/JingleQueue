import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { hostPhotoKey, MAX_PHOTOS, parsePhoto, photoChannel, readPhotos, writePhotos, type EventPhoto } from '../lib/eventPhotos';

export function useEventPhotos() {
  const [key] = useState(hostPhotoKey);
  const [photos, setPhotos] = useState<EventPhoto[]>([]);
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<EventPhoto[]>([]);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const queue = useRef<Promise<void>>(Promise.resolve());

  // Serialize all persistence and acknowledge only after a successful write.
  const change = useCallback((update: (previous: EventPhoto[]) => EventPhoto[]) => {
    const task = queue.current.then(async () => {
      const next = update(ref.current);
      if (next === ref.current) return;
      await writePhotos(key, next);
      ref.current = next;
      setPhotos(next);
    });
    queue.current = task.catch(() => undefined);
    return task;
  }, [key]);

  useEffect(() => {
    let alive = true;
    let channel: ReturnType<typeof photoChannel> | undefined;
    let pending = 0;
    async function ack(id: string, ok: boolean, message?: string) {
      if (!alive || !channel) return;
      try { await channel.send({ type: 'broadcast', event: 'photo-ack', payload: { id, ok, message } }); }
      catch { /* guest can retry with the same id */ }
    }
    const start = async () => {
      try {
        const saved = await readPhotos(key);
        if (!alive) return;
        ref.current = saved;
        setPhotos(saved);
        // Create the connection only after storage is ready; this also avoids
        // a duplicate subscription during React StrictMode's setup/cleanup.
        channel = photoChannel(key);
        channel.on('broadcast', { event: 'photo-upload' }, ({ payload }) => {
          const photo = parsePhoto(payload);
          if (!photo || !alive) return;
          if (!enabledRef.current) { void ack(photo.id, false, 'Ведущий временно отключил загрузку фото.'); return; }
          if (pending >= 8) { void ack(photo.id, false, 'Слишком много фото одновременно. Повторите чуть позже.'); return; }
          pending++;
          void (async () => {
            const image = new Image();
            image.src = photo.data;
            await image.decode();
            if (!image.naturalWidth || !image.naturalHeight || Math.max(image.naturalWidth, image.naturalHeight) > 1600) throw new Error('Некорректное изображение.');
            await change(previous => {
            if (previous.some(p => p.id === photo.id)) return previous;
            if (previous.length >= MAX_PHOTOS) throw new Error('Фотогалерея заполнена (300 фото).');
            return [...previous, photo];
            });
          })().then(() => ack(photo.id, true)).catch(e => {
            setError(e instanceof Error ? e.message : 'Не удалось сохранить фото.');
            return ack(photo.id, false, 'Фото не сохранено. Проверьте свободное место или лимит галереи.');
          }).finally(() => { pending--; });
        }).subscribe(status => {
          if (!alive) return;
          setReady(status === 'SUBSCRIBED');
          if (status === 'SUBSCRIBED') setError(null);
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setError('Нет соединения с фотогалереей.');
        });
      } catch {
        if (alive) setError('Не удалось открыть хранилище фото в браузере ведущего.');
      }
    };
    void start();
    return () => { alive = false; if (channel) void supabase.removeChannel(channel); };
  }, [key, change]);

  const remove = (id: string) => {
    void change(previous => previous.filter(photo => photo.id !== id)).catch(() => setError('Не удалось удалить фото.'));
  };
  const clear = () => {
    void change(() => []).catch(() => setError('Не удалось очистить галерею.'));
  };
  return { key, photos, ready, enabled, setEnabled, error, remove, clear };
}
