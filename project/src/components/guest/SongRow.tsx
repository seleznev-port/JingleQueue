import { Link } from 'react-router-dom';

import {
  Plus,
  Youtube,
  ListMusic,
  Check,
  Link2,
  Music2,
} from 'lucide-react';

import { Song } from '../../data/songs';

interface SongRowProps {
  song: Song;
  onAdd: (song: Song) => void;
  added?: boolean;
  showAddedBy?: boolean;
}

export function SongRow({
  song,
  onAdd,
  added = false,
  showAddedBy = false,
}: SongRowProps) {
  return (
    <div className="group flex items-center gap-3 rounded-2xl p-2 transition-colors duration-200 hover:bg-white/[0.07] sm:px-3">
      <div className="relative shrink-0">
        <img
          src={song.albumArt}
          alt=""
          className="h-12 w-12 rounded-lg object-cover ring-1 ring-white/15"
          loading="lazy"
        />

        <span className="absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/70">
          <Youtube className="h-2.5 w-2.5 text-red-400" />
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-cream">
          {song.title}
        </p>

        <p className="truncate text-xs text-cream/60">
          {song.artist}
          {showAddedBy && song.addedBy
            ? ` · added by ${song.addedBy}`
            : ''}
        </p>
      </div>

      <span className="shrink-0 text-[11px] tabular-nums text-cream/50 sm:text-xs">
        {song.duration}
      </span>

      <button
        onClick={() => onAdd(song)}
        disabled={added}
        className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-all duration-200 active:scale-95 ${
          added
            ? 'bg-forest-500/30 text-gold-300 ring-1 ring-gold-400/40'
            : 'bg-gradient-to-r from-gold-400 to-gold-600 text-forest-950 shadow-[0_0_16px_rgba(230,189,87,0.3)] hover:brightness-110'
        }`}
        aria-label={
          added
            ? `${song.title} added to queue`
            : `Add ${song.title} to queue`
        }
      >
        {added ? (
          <>
            <Check className="h-3.5 w-3.5" /> Added
          </>
        ) : (
          <>
            <Plus className="h-3.5 w-3.5" /> Add
          </>
        )}
      </button>
    </div>
  );
}

interface PlaylistPreviewProps {
  playlist: Song[];
}

export function PlaylistPreview({
  playlist,
}: PlaylistPreviewProps) {
  return (
    <section
      className="glass animate-fade-up rounded-3xl p-5"
      style={{ animationDelay: '200ms' }}
    >
      <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold text-cream">
        <ListMusic className="h-5 w-5 text-gold-400" />
        Current playlist
      </h3>

      {playlist.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center">
          <Music2 className="h-7 w-7 text-cream/30" />

          <p className="text-sm text-cream/60">
            Nothing queued yet. Add the first song!
          </p>
        </div>
      ) : (
        <ul className="space-y-1.5">
          {playlist.map((song, i) => (
            <li
              key={song.id}
              className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-white/[0.05]"
            >
              <span className="w-4 text-center text-xs tabular-nums text-cream/40">
                {i + 1}
              </span>

              <img
                src={song.albumArt}
                alt=""
                className="h-9 w-9 shrink-0 rounded-md object-cover ring-1 ring-white/15"
                loading="lazy"
              />

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-cream sm:text-sm">
                  {song.title}
                </p>

                <p className="truncate text-[11px] text-cream/60">
                  {song.artist} · {song.source === 'yandex' ? 'Яндекс Музыка' : 'YouTube'}
                </p>
              </div>

              <span className="shrink-0 text-[11px] tabular-nums text-cream/50">
                {song.duration}
              </span>
            </li>
          ))}
        </ul>
      )}

      <Link
        to="/party"
        className="mt-4 flex items-center justify-center gap-2 rounded-full border border-white/15 py-2 text-xs font-semibold text-cream/70 transition hover:bg-white/5 hover:text-cream"
      >
        <Link2 className="h-3.5 w-3.5" />
        View party screen
      </Link>
    </section>
  );
}