import { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import type { EventPhoto } from '../../lib/eventPhotos';
import { photoMoment, startPhotoMoments } from '../../lib/photoMoments';

const alignment = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end',
};

export function PhotoMoments({ photos, enabled }: { photos: EventPhoto[]; enabled: boolean }) {
  const [frame, setFrame] = useState<number | null>(null);
  const hasPhotos = photos.length > 0;

  // This component owns presentation timers only; it never touches the player.
  useEffect(() => {
    if (!enabled || !hasPhotos) {
      setFrame(null);
      return;
    }
    return startPhotoMoments(setFrame, {
      set: (fn, ms) => window.setTimeout(fn, ms),
      clear: id => window.clearTimeout(id),
    });
  }, [enabled, hasPhotos]);

  if (!enabled || !hasPhotos || frame === null) return null;
  const moment = photoMoment(frame, photos.length);
  const visible = moment.indices.map(index => photos[index]);

  return (
    <div data-photo-position={moment.position} className={`pointer-events-none absolute inset-0 z-20 flex items-center ${alignment[moment.position]}`}>
      <section key={frame} aria-label="Фото с вечеринки" className={`photo-moment w-full max-w-[420px] overflow-hidden rounded-2xl border border-gold-300/50 bg-forest-950 p-2 shadow-[0_12px_42px_rgba(0,0,0,.45)] ${moment.collage ? 'sm:max-w-[480px]' : 'sm:max-w-[350px]'}`}>
        <div className="mb-2 flex items-center gap-2 px-2 text-xs font-semibold tracking-wide text-gold-300">
          <Camera className="h-4 w-4" /> Моменты вечеринки
        </div>
        <div className={`grid h-32 gap-1.5 sm:h-36 ${moment.collage ? 'grid-cols-2 grid-rows-2' : 'grid-cols-1'}`}>
          {visible.map((photo, index) => (
            <div key={photo.id} className={`relative min-h-0 min-w-0 overflow-hidden rounded-xl bg-black/50 ${moment.collage && index === 0 ? 'row-span-2' : ''}`}>
              <img src={photo.data} alt={`Фото от ${photo.name}`} className={`h-full w-full ${moment.collage ? 'object-cover' : 'object-contain'}`} />
              <span className="absolute bottom-1 left-1 max-w-[90%] truncate rounded-full bg-black/75 px-2 py-1 text-[10px] text-white">{photo.name}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function PhotoModeration({ photos, ready, enabled, onToggle, onRemove, onClear, error, showMoments, onToggleMoments }: {
  showMoments: boolean; onToggleMoments: () => void;
  photos: EventPhoto[]; ready: boolean; enabled: boolean; onToggle: () => void; onRemove: (id:string) => void; onClear: () => void; error: string | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="glass rounded-3xl p-4">
      <div className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-display text-lg text-cream"><Camera className="h-5 w-5 text-gold-400" /> Фото · {photos.length}</h3>
        <button type="button" onClick={() => setOpen(v => !v)} className="rounded-full bg-white/10 px-3 py-1 text-xs text-cream">{open ? 'Свернуть' : 'Управлять'}</button>
      </div>
      <p className="mt-2 text-xs text-cream/70">{ready ? enabled ? 'Приём фото открыт' : 'Приём фото остановлен' : 'Подключение к галерее…'}</p>
      <button type="button" aria-pressed={showMoments} onClick={onToggleMoments} className="mt-3 w-full rounded-full border border-white/10 bg-white/10 px-3 py-2 text-xs text-cream">
        {showMoments ? 'Скрыть показ фото' : 'Включить показ фото'}
      </button>
      {error && <p role="alert" className="mt-2 text-xs text-yellow-100">{error}</p>}
      {open && <div className="mt-3 space-y-3">
        <button type="button" onClick={onToggle} className="w-full rounded-full bg-white/10 px-3 py-2 text-sm text-cream">{enabled ? 'Остановить загрузку' : 'Разрешить загрузку'}</button>
        <div className="grid max-h-80 grid-cols-3 gap-2 overflow-auto">
          {photos.map(photo => <div key={photo.id} className="relative"><img src={photo.data} alt={photo.name} loading="lazy" className="aspect-square w-full rounded-lg object-cover" /><button type="button" aria-label={`Удалить фото ${photo.name}`} onClick={() => onRemove(photo.id)} className="absolute right-1 top-1 rounded-full bg-black/80 p-1 text-white"><X className="h-4 w-4" /></button></div>)}
        </div>
        {!!photos.length && <button type="button" onClick={() => { if (window.confirm('Удалить все фотографии этого мероприятия?')) onClear(); }} className="w-full rounded-full bg-wine-700/50 px-3 py-2 text-sm text-cream">Удалить все фото</button>}
        <p className="text-xs text-cream/50">Хранятся на этом компьютере в браузере ведущего. До 300 снимков.</p>
      </div>}
    </section>
  );
}
