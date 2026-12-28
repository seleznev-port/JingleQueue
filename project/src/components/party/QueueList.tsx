import { ListMusic, Music2, Trash2 } from 'lucide-react';
import { Song } from '../../data/songs';

interface QueueListProps {
  queue: Song[];
  onRemove?: (id: string) => void;
}

export default function QueueList({
  queue,
  onRemove,
}: QueueListProps) {
  return (
    <section
      className="glass animate-fade-up rounded-3xl p-5 sm:p-6"
      style={{ animationDelay: '120ms' }}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-cream">
          <ListMusic className="h-5 w-5 text-gold-400" />
          Up next
        </h3>

        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-cream/70">
          {queue.length} in queue
        </span>
      </div>

      {queue.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
          <Music2 className="h-8 w-8 text-cream/30" />

          <p className="text-cream/60">
            The queue is empty — time for guests to add songs!
          </p>
        </div>
      ) : (
        <ol className="space-y-2">
          {queue.map((song, i) => (
            <li
              key={song.id}
              className="group flex items-center gap-3 rounded-2xl p-2 transition-colors duration-200 hover:bg-white/[0.07] sm:gap-4 sm:px-3"
            >
              <span className="w-5 text-center text-sm tabular-nums text-cream/40 group-hover:hidden">
                {i + 1}
              </span>

              <span className="hidden w-5 text-center text-gold-400 group-hover:inline">
                <Music2 className="h-4 w-4" />
              </span>

              <img
                src={song.albumArt}
                alt=""
                className="h-11 w-11 shrink-0 rounded-lg object-cover ring-1 ring-white/15 sm:h-12 sm:w-12"
                loading="lazy"
              />

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-cream sm:text-base">
                  {song.title}
                </p>

                <p className="truncate text-xs text-cream/60 sm:text-sm">
                  {song.artist} · {song.source === 'yandex' ? 'Яндекс Музыка' : 'YouTube'} · added by {song.addedBy}
                </p>
              </div>

              <span className="shrink-0 text-xs tabular-nums text-cream/50">
                {song.duration}
              </span>

              {onRemove && (
                <button
                  onClick={() => onRemove(song.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-cream/30 opacity-0 transition-all hover:bg-wine-700/50 hover:text-wine-500 group-hover:opacity-100"
                  aria-label={`Remove ${song.title} from queue`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}