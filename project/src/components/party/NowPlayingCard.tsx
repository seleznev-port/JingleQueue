import { SkipBack, SkipForward, Play, Pause, Repeat, Shuffle, Volume2, Heart } from 'lucide-react';
import { Song } from '../../data/songs';

interface NowPlayingProps {
  song: Song;
  isPlaying: boolean;
  progressSeconds: number;
  onTogglePlay: () => void;
  onSkip: (direction: 1 | -1) => void;
}

function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function durationToSeconds(d: string): number {
  const [m, s] = d.split(':').map(Number);
  return m * 60 + s;
}

export default function NowPlayingCard({
  song,
  isPlaying,
  progressSeconds,
  onTogglePlay,
  onSkip,
}: NowPlayingProps) {
  const totalSeconds = durationToSeconds(song.duration);
  const elapsed = Math.min(progressSeconds, totalSeconds);
  const pct = (elapsed / totalSeconds) * 100;

  return (
    <section className="glass-strong animate-fade-up relative overflow-hidden rounded-3xl">
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: `url(${song.albumArt})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(60px) saturate(1.4)',
        }}
      />
      <div className="relative grid gap-6 p-5 sm:grid-cols-[minmax(0,260px)_1fr] sm:items-center sm:gap-8 sm:p-7">
        <div className="relative mx-auto w-full max-w-[280px]">
          <div
            className={`overflow-hidden rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] ring-1 ring-white/20 ${
              isPlaying ? 'animate-float-slow' : ''
            }`}
          >
            <img
              src={song.albumArt}
              alt={`${song.title} album art`}
              className="aspect-square w-full object-cover"
            />
          </div>
          {isPlaying && (
            <div className="absolute -bottom-3 left-1/2 flex h-9 -translate-x-1/2 items-end gap-1 rounded-full glass-strong px-3 pb-1 pt-1.5">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-gold-400"
                  style={{
                    height: `${6 + ((i * 7) % 14)}px`,
                    animation: `pulse-soft ${0.7 + i * 0.18}s ease-in-out infinite`,
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 text-center sm:text-left">
          <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-wine-700/50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300 ring-1 ring-wine-500/40">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gold-400" />
            </span>
            Now playing
          </p>
          <h2 className="font-display truncate text-3xl font-bold leading-tight text-cream sm:text-4xl">
            {song.title}
          </h2>
          <p className="mt-1.5 text-lg text-cream/70">{song.artist}</p>

          <div className="mt-5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-gold-300 to-gold-500 transition-[width] duration-1000 ease-linear"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-xs tabular-nums text-cream/60">
              <span>{formatSeconds(elapsed)}</span>
              <span>{song.duration}</span>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-3 sm:justify-start sm:gap-4">
            <button
              className="hidden h-10 w-10 items-center justify-center rounded-full text-cream/60 transition hover:bg-white/10 hover:text-cream sm:flex"
              aria-label="Shuffle"
            >
              <Shuffle className="h-5 w-5" />
            </button>
            <button
              onClick={() => onSkip(-1)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-cream/80 transition hover:bg-white/10 hover:text-cream"
              aria-label="Previous song"
            >
              <SkipBack className="h-5 w-5 fill-current" />
            </button>
            <button
              onClick={onTogglePlay}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-gold-300 to-gold-600 text-forest-950 shadow-[0_0_30px_rgba(230,189,87,0.45)] transition-all duration-300 hover:scale-105 hover:shadow-[0_0_40px_rgba(230,189,87,0.65)] active:scale-95"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="h-7 w-7 fill-current" />
              ) : (
                <Play className="ml-1 h-7 w-7 fill-current" />
              )}
            </button>
            <button
              onClick={() => onSkip(1)}
              className="flex h-11 w-11 items-center justify-center rounded-full text-cream/80 transition hover:bg-white/10 hover:text-cream"
              aria-label="Next song"
            >
              <SkipForward className="h-5 w-5 fill-current" />
            </button>
            <button
              className="hidden h-10 w-10 items-center justify-center rounded-full text-cream/60 transition hover:bg-white/10 hover:text-cream sm:flex"
              aria-label="Repeat"
            >
              <Repeat className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 hidden items-center gap-3 sm:flex">
            <Volume2 className="h-4 w-4 shrink-0 text-cream/60" />
            <div className="h-1 w-28 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-3/4 rounded-full bg-cream/60" />
            </div>
            <Heart className="ml-auto h-4 w-4 shrink-0 text-wine-500 transition-transform hover:scale-110" />
          </div>
        </div>
      </div>
    </section>
  );
}
