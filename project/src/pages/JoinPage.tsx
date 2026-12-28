import { useEffect, useMemo, useRef, useState } from 'react';

import {
  Search,
  Youtube,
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
import GuestPhotos from '../components/photos/GuestPhotos';

import { SongRow, PlaylistPreview } from '../components/guest/SongRow';

import { looksLikeYoutubeUrl, Song } from '../data/songs';

import { searchYouTube } from '../lib/youtube';
import { searchYandex, YandexResult } from '../lib/yandex';
import { formatDuration } from '../lib/duration';

import {
  addSongToQueue,
  type AddSongInput,
  DuplicateSongError,
  extractYoutubeId,
} from '../lib/queue';

import { usePartyQueue } from '../hooks/usePartyQueue';

import { getNickname, saveNickname } from '../lib/nickname';

import NicknameGate from '../components/NicknameGate';

import catalogAliases from '../data/catalogAliases.json';
import catalog from '../data/catalog.json';

const normalize = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, ' ');
const indexText = (value: string) =>
  normalize(value)
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, '');
const aliases: Record<string, string> = catalogAliases;
const collections = ['Новый год', 'Поп и рэп', 'TikTok'];
const artists = Object.keys(aliases)
  .filter((name) => !collections.includes(name))
  .sort((a, b) => a.localeCompare(b, 'ru'));
const tracks = catalog.map(({ id, title, artist, groups, seconds }) => ({
  groups,
  id,
  youtubeId: id,
  title,
  artist,
  duration: formatDuration(seconds),
  durationSeconds: seconds,
  addedBy: '',
  albumArt: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
  index: [artist, title, ...groups, ...groups.map((g) => aliases[g])].map(indexText).join(' '),
}));

export default function JoinPage() {
  const [nickname, setNickname] = useState<string | null>(() => getNickname());

  const [query, setQuery] = useState('');

  const [results, setResults] = useState<Song[]>([]);

  const [searchLoading, setSearchLoading] = useState(false);

  const [searchError, setSearchError] = useState<string | null>(null);

  const [yandexResults, setYandexResults] = useState<YandexResult[]>([]);
  const [yandexLoading, setYandexLoading] = useState(false);
  const [yandexError, setYandexError] = useState<string | null>(null);

  const [youtubeUrl, setYoutubeUrl] = useState('');

  const [urlNotice, setUrlNotice] = useState<string | null>(null);

  const [addingIds, setAddingIds] = useState<Set<string>>(new Set());

  const [toast, setToast] = useState<string | null>(null);

  const { queue: dbQueue, loading, error, refresh } = usePartyQueue();

  const [expanded, setExpanded] = useState(false);
  const [group, setGroup] = useState('');
  const [limit, setLimit] = useState(10);
  const [submitted, setSubmitted] = useState('');
  const pending = useRef<AbortController | null>(null);
  const yandexPending = useRef<AbortController | null>(null);
  useEffect(() => () => {
    pending.current?.abort();
    yandexPending.current?.abort();
  }, []);
  const term = normalize(query);
  const matches = useMemo(() => {
    if (!term) return group ? tracks.filter((song) => song.groups.includes(group)) : tracks;
    const words = term.split(' ').map(indexText).filter(Boolean);
    return tracks.filter((song) =>
      words.every((word) => song.index.includes(word))
    );
  }, [term, group]);

  function editQuery(value: string) {
    setGroup('');
    setQuery(value);
    if (normalize(value) === term) return;
    pending.current?.abort();
    pending.current = null;
    setResults([]);
    setSearchError(null);
    setSearchLoading(false);
    yandexPending.current?.abort();
    yandexPending.current = null;
    setYandexResults([]);
    setYandexError(null);
    setYandexLoading(false);
    setSubmitted('');
    setExpanded(false);
    setLimit(10);
  }

  async function runYoutubeSearch(searchTerm: string) {
    if (!searchTerm || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setSubmitted(normalize(searchTerm));
    setSearchLoading(true);
    setSearchError(null);
    try {
      const videos = await searchYouTube(searchTerm, controller.signal);
      if (controller.signal.aborted) return;
      setResults(videos.map((video) => ({
        id: video.id,
        youtubeId: video.id,
        title: video.title,
        artist: video.artist,
        duration: video.isLive ? 'LIVE' : formatDuration(video.durationSeconds),
        durationSeconds: video.durationSeconds,
        isLive: video.isLive,
        albumArt: video.thumbnailUrl,
        addedBy: '',
      })));
    } catch (error) {
      if (!controller.signal.aborted) setSearchError(
        error instanceof Error ? error.message : 'Поиск недоступен.'
      );
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setSearchLoading(false);
      }
    }
  }

  async function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    if (!term || pending.current || (submitted === term && !searchError)) return;
    await runYoutubeSearch(term);
  }

  async function submitYandexSearch() {
    if (!term || yandexPending.current) return;
    const controller = new AbortController();
    yandexPending.current = controller;
    setYandexLoading(true);
    setYandexError(null);
    setYandexResults([]);
    try {
      const found = await searchYandex(term, controller.signal);
      if (!controller.signal.aborted) setYandexResults(found);
    } catch (error) {
      if (!controller.signal.aborted) setYandexError(
        error instanceof Error ? error.message : 'Поиск Яндекс Музыки недоступен.'
      );
    } finally {
      if (yandexPending.current === controller) {
        yandexPending.current = null;
        setYandexLoading(false);
      }
    }
  }

  async function findYandexTrackOnYouTube(track: YandexResult) {
    const searchTerm = `${track.title} ${track.artist}`;
    setQuery(searchTerm);
    setYandexResults([]);
    setYandexError(null);
    setResults([]);
    setSearchError(null);
    await runYoutubeSearch(searchTerm);
  }

  const playlist = dbQueue;

  const showToast = (msg: string) => {
    setToast(msg);

    window.setTimeout(() => setToast(null), 2600);
  };

  const addSong = async (song: AddSongInput) => {
    const key = song.source === 'yandex' ? `yandex:${song.yandexId}` : `youtube:${song.youtubeId}`;
    if (addingIds.has(key)) return;

    setAddingIds((prev) => new Set(prev).add(key));

    try {
      await addSongToQueue({
        ...song,
        addedBy: nickname ?? 'Гость',
      });

      showToast(`"${song.title}" added to the party queue!`);

      editQuery('');
      setResults([]);
      setSearchError(null);

      await refresh();
    } catch (e) {
      if (e instanceof DuplicateSongError) {
        showToast('This song is already in the queue.');
      } else {
        showToast(
          e instanceof Error ? e.message : 'The song could not be added.'
        );
      }
    } finally {
      setAddingIds((prev) => {
        const next = new Set(prev);

        next.delete(key);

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
      setUrlNotice('Could not read a YouTube video id from that link.');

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
    () => new Set(playlist.map((s) => s.youtubeId).filter(Boolean)),
    [playlist]
  );

  const queuedYandexIds = useMemo(
    () => new Set(playlist.filter((s) => s.source === 'yandex').map((s) => s.yandexId)),
    [playlist]
  );

  function renderSongs(songs: Song[]) {
    return (
      <div className="space-y-1">
        {songs.map((song: Song) => {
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
    );
  }

  if (!nickname) {
    return (
      <div className="relative min-h-screen">
        <Snowfall count={30} />

        <ChristmasLights />

        <NicknameGate
          onConfirmed={(name) => setNickname(saveNickname(name) ? name : null)}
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
            Welcome to the <span className="gold-text">party!</span>
          </h1>

          <p className="mt-2 text-sm text-cream/60">
            Search for a holiday hit or paste a YouTube link — the host's
            speakers will do the rest.
          </p>
        </section>

        <div className="mb-5"><GuestPhotos nickname={nickname} /></div>

        {/* Search */}

        <section
          className="glass-strong animate-fade-up rounded-3xl p-4"
          style={{ animationDelay: '80ms' }}
        >
          <form onSubmit={submitSearch} className="flex items-center gap-2">
            <input
              value={query}
              onChange={(e) => editQuery(e.target.value)}
              placeholder="Песня или артист"
              maxLength={160}
              className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/[0.07] px-4 py-3 text-sm text-cream outline-none focus:border-gold-400"
              type="search"
              enterKeyHint="search"
              aria-label="Search songs"
            />
            <button
              type="submit"
              disabled={
                !term || searchLoading || (submitted === term && !searchError)
              }
              className="flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-gold-400 to-gold-600 px-3 py-3 text-xs font-semibold text-forest-950 disabled:opacity-50"
            >
              <Search className="h-4 w-4" /> YouTube
            </button>
            <button
              type="button"
              onClick={submitYandexSearch}
              disabled={!term || yandexLoading}
              className="flex shrink-0 items-center gap-1 rounded-full border border-yellow-300/40 bg-yellow-300/10 px-3 py-3 text-xs font-semibold text-yellow-100 disabled:opacity-50"
            >
              <Search className="h-4 w-4" /> Яндекс
            </button>
          </form>
          <p className="mt-2 px-1 text-xs text-cream/70">
            Каталог ищет сразу. YouTube и Яндекс запускаются отдельно по кнопке.
          </p>

          {/* YouTube URL add */}

          <form onSubmit={handleYoutubeSubmit} className="mt-3">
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
              <p className="mt-2 px-1 text-xs text-wine-500">{urlNotice}</p>
            )}
          </form>

          {/* Results */}

          <div className="mt-4">
            {searchLoading && (
              <p role="status" className="flex items-center gap-2 py-3 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" /> Ищем на YouTube…
              </p>
            )}
            {searchError && (
              <p role="alert" className="py-3 text-sm text-gold-300">
                {searchError} Можно выбрать трек в каталоге или вставить ссылку
                выше.
              </p>
            )}
            {submitted && !searchLoading && !searchError && !results.length && (
              <p className="py-3 text-sm">YouTube ничего не нашёл.</p>
            )}
            {results.length > 0 && (
              <p className="mb-2 text-sm text-gold-300">
                YouTube · {results.length}
              </p>
            )}
            {results.length > 0 && renderSongs(results)}
            {yandexLoading && (
              <p role="status" className="flex items-center gap-2 py-3 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" /> Ищем в Яндекс Музыке…
              </p>
            )}
            {yandexError && (
              <p role="alert" className="py-2 text-sm text-yellow-100">{yandexError}</p>
            )}
            {yandexResults.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-sm text-yellow-100">Яндекс Музыка · {yandexResults.length}</p>
                {yandexResults.map((track) => (
                  <div key={track.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.05] p-2">
                    {track.thumbnailUrl ? (
                      <img src={track.thumbnailUrl} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" loading="lazy" />
                    ) : (
                      <div className="h-12 w-12 shrink-0 rounded-lg bg-white/10" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-cream">{track.title}</p>
                      <p className="truncate text-xs text-cream/60">{track.artist}</p>
                      <button type="button" className="block text-left text-[11px] text-cream/60 hover:underline disabled:opacity-50"
                        disabled={searchLoading} onClick={() => findYandexTrackOnYouTube(track)}>
                        Найти на YouTube (необязательно)
                      </button>
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums text-cream/50">
                      {track.durationSeconds ? formatDuration(track.durationSeconds) : '—'}
                    </span>
                    <button
                      type="button"
                      onClick={() => addSong({
                        source: 'yandex',
                        yandexId: track.id,
                        yandexUrl: track.url,
                        durationSeconds: track.durationSeconds,
                        title: track.title,
                        artist: track.artist,
                        thumbnailUrl: track.thumbnailUrl,
                      })}
                      disabled={queuedYandexIds.has(track.id) || addingIds.has(`yandex:${track.id}`)}
                      className="shrink-0 rounded-full bg-gradient-to-r from-gold-400 to-gold-600 px-3 py-2 text-[11px] font-semibold text-forest-950 disabled:opacity-50"
                    >
                      {queuedYandexIds.has(track.id) ? 'В очереди' : addingIds.has(`yandex:${track.id}`) ? 'Добавляем…' : '+ В очередь'}
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              className="w-full rounded-xl bg-white/5 px-3 py-3 text-left text-sm text-gold-300"
              aria-expanded={expanded || (!!term && !results.length)}
              onClick={() => {
                setGroup('');
                setExpanded(!expanded);
                setLimit(10);
              }}
              disabled={!!term && !results.length}
            >
              {term ? 'В каталоге' : 'Каталог песен'} · {matches.length}{' '}
              {term && !results.length ? '' : expanded ? '−' : '+'}
            </button>
            {(expanded || (!!term && !results.length)) && (
              <>
                {!term && (
                  <select
                    aria-label="Выбрать исполнителя"
                    className="w-full rounded-xl border border-white/10 bg-[#102820] px-3 py-3 text-base text-cream"
                    value={group}
                    onChange={(event) => {
                      setGroup(event.target.value);
                      setLimit(20);
                    }}
                  >
                    <option value="">Все песни</option>
                    {collections.map((name) => <option key={name}>{name}</option>)}
                    <optgroup label="Исполнители">
                      {artists.map((name) => <option key={name}>{name}</option>)}
                    </optgroup>
                  </select>
                )}
                {renderSongs(matches.slice(0, limit))}
                {matches.length > limit && (
                  <button
                    type="button"
                    className="w-full py-3 text-sm text-gold-300"
                    onClick={() => setLimit((n) => n + 20)}
                  >
                    Показать ещё
                  </button>
                )}
              </>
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

              <p className="text-sm text-cream/80">{error}</p>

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
          <Music4 className="h-3.5 w-3.5" />1 песня — 1 шотик) · Новый год у
          барашкиных
        </p>
      </div>

      {/* Toast */}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 w-[calc(100%-2.5rem)] max-w-sm -translate-x-1/2 animate-fade-up">
          <div className="glass-strong flex items-center gap-3 rounded-2xl px-4 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-500/30 ring-1 ring-gold-400/40">
              <Music4 className="h-4 w-4 text-gold-300" />
            </span>

            <p className="text-sm font-medium text-cream">{toast}</p>
          </div>
        </div>
      )}
    </div>
  );
}
