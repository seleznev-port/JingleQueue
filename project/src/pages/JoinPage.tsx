import { useEffect, useMemo, useState } from 'react';

import {
  Search,
  Youtube,
  Sparkles,
  Users,
  Plus,
  Pencil,
  Loader2,
  Music4,
  PartyPopper,
  CircleAlert,
} from 'lucide-react';

import Snowfall from '../components/Snowfall';
import ChristmasLights from '../components/ChristmasLights';
import Logo from '../components/Logo';

import {
  SongRow,
  PlaylistPreview,
} from '../components/guest/SongRow';

import {
  looksLikeYoutubeUrl,
  Song,
} from '../data/songs';

import { searchYouTube } from '../lib/youtube';
import { formatDuration } from '../lib/duration';

import {
  addSongToQueue,
  DuplicateSongError,
  extractYoutubeId,
} from '../lib/queue';

import { usePartyQueue } from '../hooks/usePartyQueue';

import {
  getNickname,
  saveNickname,
} from '../lib/nickname';

import NicknameGate from '../components/NicknameGate';

export default function JoinPage() {
  const [nickname, setNickname] = useState<string | null>(
    () => getNickname()
  );

  const [query, setQuery] = useState('');

  const [results, setResults] = useState<Song[]>([]);

  const [searchLoading, setSearchLoading] = useState(false);

  const [searchError, setSearchError] = useState<string | null>(
    null
  );

  const [youtubeUrl, setYoutubeUrl] = useState('');

  const [urlNotice, setUrlNotice] = useState<string | null>(
    null
  );

  const [addingIds, setAddingIds] = useState<Set<string>>(
    new Set()
  );

  const [toast, setToast] = useState<string | null>(null);

  const {
    queue: dbQueue,
    loading,
    error,
    refresh,
  } = usePartyQueue();

  useEffect(() => {
    const q = query.trim();

    if (!q) {
      setResults([]);
      setSearchLoading(false);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError(null);

      try {
        const videos = await searchYouTube(q, controller.signal);

        if (!cancelled) {
          setResults(
            videos.map((video) => ({
              id: video.id,
              youtubeId: video.id,
              title: video.title,
              artist: video.artist,
              duration: video.isLive
                ? 'LIVE'
                : formatDuration(video.durationSeconds),
              durationSeconds: video.durationSeconds,
              isLive: video.isLive,
              albumArt: video.thumbnailUrl,
              addedBy: '',
            }))
          );
        }
      } catch (error) {
        if (!cancelled) {
          setResults([]);

          setSearchError(
            error instanceof Error
              ? error.message
              : 'YouTube search failed.'
          );
        }
      } finally {
        if (!cancelled) {
          setSearchLoading(false);
        }
      }
    }, 450);

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  const playlist = dbQueue;

  const showToast = (msg: string) => {
    setToast(msg);

    window.setTimeout(() => setToast(null), 2600);
  };

  const addSong = async (song: {
    youtubeId: string;
    title: string;
    artist?: string;
    thumbnailUrl?: string;
  }) => {
    if (addingIds.has(song.youtubeId)) return;

    setAddingIds((prev) =>
      new Set(prev).add(song.youtubeId)
    );

    try {
      await addSongToQueue({
        ...song,
        addedBy: nickname ?? 'Гость',
      });

      showToast(
        `"${song.title}" added to the party queue!`
      );

      setQuery('');
      setResults([]);
      setSearchError(null);

      await refresh();
    } catch (e) {
      if (e instanceof DuplicateSongError) {
        showToast('This song is already in the queue.');
      } else {
        showToast(
          e instanceof Error
            ? e.message
            : 'The song could not be added.'
        );
      }
    } finally {
      setAddingIds((prev) => {
        const next = new Set(prev);

        next.delete(song.youtubeId);

        return next;
      });
    }
  };

  const handleYoutubeSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const url = youtubeUrl.trim();

    if (!looksLikeYoutubeUrl(url)) {
      setUrlNotice(
        'That does not look like a YouTube link. Try a youtube.com/watch or youtu.be URL.'
      );

      return;
    }

    const youtubeId = extractYoutubeId(url);

    if (!youtubeId) {
      setUrlNotice(
        'Could not read a YouTube video id from that link.'
      );

      return;
    }

    setUrlNotice(null);
    setYoutubeUrl('');

    addSong({
      youtubeId,
      title: 'Your YouTube Song',
      artist: 'Added via link',
      thumbnailUrl: `https://img.youtube.com/vi/${youtubeId}/mqdefault.jpg`,
    });
  };

  const queuedYoutubeIds = useMemo(
    () =>
      new Set(
        playlist
          .map((s) => s.youtubeId)
          .filter(Boolean)
      ),
    [playlist]
  );

  if (!nickname) {
    return (
      <div className="relative min-h-screen">
        <Snowfall count={30} />

        <ChristmasLights />

        <NicknameGate
          onConfirmed={(name) =>
            setNickname(saveNickname(name) ? name : null)
          }
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <Snowfall count={30} />

      <ChristmasLights />

      <div className="relative z-10 mx-auto max-w-lg px-5 pb-28">
        <header className="flex items-center justify-between py-5">
          <Logo />

          <div className="flex items-center gap-2">
            <button
              onClick={() => setNickname(null)}
              className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-gold-200 transition hover:bg-white/10"
              title="Изменить имя"
            >
              <Pencil className="h-3 w-3 text-gold-400" />

              {nickname}
            </button>

            <span className="glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-gold-200">
              <Users className="h-3.5 w-3.5 text-gold-400" />

              {playlist.length}
            </span>
          </div>
        </header>

        {/* Welcome */}

        <section className="animate-fade-up mb-7 text-center">
          <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-wine-700/50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300 ring-1 ring-wine-500/40">
            <PartyPopper className="h-3 w-3" />

            You're in
          </p>

          <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
            Welcome to the{' '}

            <span className="gold-text">party!</span>
          </h1>

          <p className="mt-2 text-sm text-cream/60">
            Search for a holiday hit or paste a YouTube link —
            the host's speakers will do the rest.
          </p>
        </section>

        {/* Search */}

        <section
          className="glass-strong animate-fade-up rounded-3xl p-4"
          style={{ animationDelay: '80ms' }}
        >
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-cream/40" />

            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search songs or artists…"
              className="w-full rounded-full border border-white/15 bg-white/[0.07] py-3 pl-11 pr-4 text-sm text-cream placeholder:text-cream/40 outline-none transition focus:border-gold-400/60 focus:bg-white/10 focus:ring-2 focus:ring-gold-400/30"
              type="search"
              aria-label="Search songs"
            />

            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-cream/50 hover:text-cream"
              >
                Clear
              </button>
            )}
          </label>

          {/* YouTube URL add */}

          <form
            onSubmit={handleYoutubeSubmit}
            className="mt-3"
          >
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-black/20 p-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-500/15 ring-1 ring-red-500/30">
                <Youtube className="h-4 w-4 text-red-400" />
              </span>

              <input
                value={youtubeUrl}
                onChange={(e) => {
                  setYoutubeUrl(e.target.value);
                  setUrlNotice(null);
                }}
                placeholder="Paste a YouTube URL…"
                className="min-w-0 flex-1 bg-transparent text-sm text-cream placeholder:text-cream/40 outline-none"
                aria-label="YouTube URL"
              />

              <button
                type="submit"
                className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-gold-400 to-gold-600 px-3 text-xs font-semibold text-forest-950 transition hover:brightness-110 active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />

                Add
              </button>
            </div>

            {urlNotice && (
              <p className="mt-2 px-1 text-xs text-wine-500">
                {urlNotice}
              </p>
            )}
          </form>

          {/* Results */}

          <div className="mt-4">
            {!query.trim() ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center">
                <Sparkles className="h-7 w-7 text-gold-400/70" />

                <p className="text-sm text-cream/60">
                  Start typing to search YouTube.
                </p>
              </div>
            ) : searchLoading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-cream/60">
                <Loader2 className="h-5 w-5 animate-spin text-gold-400" />

                Searching YouTube...
              </div>
            ) : searchError ? (
              <p className="px-3 py-6 text-center text-sm text-wine-500">
                {searchError}
              </p>
            ) : results.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-cream/60">
                No videos found. Try another search.
              </p>
            ) : (
              <div className="space-y-1">
                {results.map((song: Song) => {
                  const youtubeId = song.youtubeId || song.id;

                  return (
                    <SongRow
                      key={song.id}
                      song={song}
                      onAdd={(s) =>
                        addSong({
                          youtubeId,
                          title: s.title,
                          artist: s.artist,
                          thumbnailUrl: s.albumArt,
                        })
                      }
                      added={queuedYoutubeIds.has(youtubeId)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <div className="mt-6">
          {loading ? (
            <div className="glass animate-fade-up flex items-center justify-center gap-2 rounded-3xl p-8 text-sm text-cream/60">
              <Loader2 className="h-4 w-4 animate-spin text-gold-400" />

              Loading the party queue…
            </div>
          ) : error ? (
            <div className="glass animate-fade-up flex flex-col items-center gap-2 rounded-3xl p-6 text-center">
              <CircleAlert className="h-6 w-6 text-wine-500" />

              <p className="text-sm text-cream/80">
                {error}
              </p>

              <button
                onClick={() => refresh()}
                className="rounded-full bg-gradient-to-r from-gold-400 to-gold-600 px-5 py-2 text-sm font-semibold text-forest-950 transition hover:brightness-110"
              >
                Try again
              </button>
            </div>
          ) : (
            <PlaylistPreview playlist={playlist} />
          )}
        </div>

        <p className="mt-8 flex items-center justify-center gap-2 text-center text-[11px] text-cream/40">
          <Music4 className="h-3.5 w-3.5" />

          1 песня — 1 шотик) · Новый год у барашкиных
        </p>
      </div>

      {/* Toast */}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 w-[calc(100%-2.5rem)] max-w-sm -translate-x-1/2 animate-fade-up">
          <div className="glass-strong flex items-center gap-3 rounded-2xl px-4 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-500/30 ring-1 ring-gold-400/40">
              <Music4 className="h-4 w-4 text-gold-300" />
            </span>

            <p className="text-sm font-medium text-cream">
              {toast}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}