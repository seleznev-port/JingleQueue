import { useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { compressPhoto, guestPhotoKey, sendEventPhoto, type EventPhoto } from '../../lib/eventPhotos';

export default function GuestPhotos({ nickname }: { nickname: string }) {
  const key = guestPhotoKey();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef<EventPhoto | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function send() {
    if (!key || !file || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const photo = pending.current ?? { id: crypto.randomUUID(), data: await compressPhoto(file), name: nickname, created: Date.now() };
      pending.current = photo;
      await sendEventPhoto(key, photo);
      pending.current = null;
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      setMessage('Фото получено ведущим!');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Не удалось отправить фото.');
    } finally { setBusy(false); }
  }

  return (
    <section className="glass mt-5 space-y-3 rounded-3xl p-4">
      <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-cream"><Camera className="h-5 w-5 text-gold-400" /> Фото с вечеринки</h2>
      {!key ? <p className="text-sm text-cream/70">Отсканируйте QR-код на экране ведущего, чтобы отправлять фотографии.</p> : <>
        <p className="text-xs text-cream/70">Фото появится на общем экране и будет доступно участникам события. Отправляйте только те снимки, которыми можно поделиться.</p>
        <input ref={inputRef} type="file" accept="image/*" disabled={busy} onChange={event => {
          pending.current = null;
          setFile(event.target.files?.[0] ?? null);
          setMessage('');
        }} className="block w-full text-sm text-cream/80 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-cream" />
        <button type="button" disabled={!file || busy} onClick={() => void send()} className="flex w-full items-center justify-center gap-2 rounded-full bg-gold-400 px-4 py-2 font-semibold text-forest-950 disabled:opacity-40">
          {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Отправляем…</> : 'Отправить на экран'}
        </button>
        {message && <p role="status" className="text-sm text-gold-200">{message}</p>}
      </>}
    </section>
  );
}
