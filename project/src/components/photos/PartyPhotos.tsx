import { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import type { EventPhoto } from '../../lib/eventPhotos';

export function PhotoSlideshow({ photos, fallback }: { photos: EventPhoto[]; fallback?: string }) {
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    if (photos.length < 2) return;
    const timer = window.setInterval(() => setSlide(previous => previous + 1), 8000);
    return () => window.clearInterval(timer);
  }, [photos.length]);
  if (!photos.length) return <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-black/50">
    {fallback && <img src={fallback} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20 blur-lg" />}
    <div className="relative space-y-2 text-center"><Camera className="mx-auto h-10 w-10 text-gold-400" /><p className="text-lg font-semibold text-cream">Фото с вечеринки</p><p className="text-sm text-cream/70">Добавьте фото через QR-код</p></div>
  </div>;
  const collage = photos.length >= 3 && slide % 3 === 2;
  const start = slide % photos.length;
  const visible = collage ? [0, 1, 2].map(n => photos[(start+n)%photos.length]) : [photos[start]];
  return <section aria-label="Фото с вечеринки" className="relative aspect-video w-full overflow-hidden rounded-3xl border border-white/10 bg-black/70">
    <div key={slide + '-' + visible.map(p => p.id).join('-')} className={`absolute inset-0 animate-fade-up ${collage ? 'grid grid-cols-2 grid-rows-2 gap-2 p-2' : 'flex'}`}>
      {visible.map((photo, index) => <div key={photo.id} className={`relative min-h-0 min-w-0 overflow-hidden rounded-xl ${collage ? (index === 0 ? 'row-span-2' : '') : 'h-full w-full'}`}>
        <img src={photo.data} alt={`Фото от ${photo.name}`} className={`h-full w-full ${collage ? 'object-cover' : 'object-contain'}`} />
        <span className="absolute bottom-2 left-2 max-w-[85%] truncate rounded-full bg-black/60 px-3 py-1 text-xs text-white">{photo.name}</span>
      </div>)}
    </div>
  </section>;
}

export function PhotoModeration({ photos, ready, enabled, onToggle, onRemove, onClear, error }: {
  photos: EventPhoto[]; ready: boolean; enabled: boolean; onToggle: () => void; onRemove: (id:string) => void; onClear: () => void; error: string | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="glass rounded-3xl p-4">
      <div className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-display text-lg text-cream"><Camera className="h-5 w-5 text-gold-400" /> Фото · {photos.length}</h3>
        <button type="button" onClick={() => setOpen(v => !v)} className="rounded-full bg-white/10 px-3 py-1 text-xs text-cream">{open ? 'Свернуть' : 'Управлять'}</button>
      </div>
      <p className="mt-2 text-xs text-cream/70">{ready ? enabled ? 'Приём фото открыт' : 'Приём фото остановлен' : 'Подключение к галерее…'}</p>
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
