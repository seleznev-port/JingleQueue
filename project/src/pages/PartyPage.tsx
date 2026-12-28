import SearchUsage from '../components/party/SearchUsage';
import { useCallback, useMemo, useRef, useState } from 'react';

import {
  Sparkles,
  Snowflake,
  Loader2,
  CircleAlert,
  RefreshCw,
  Music2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
} from 'lucide-react';

import Snowfall from '../components/Snowfall';
import ChristmasLights from '../components/ChristmasLights';
import PartyHeader from '../components/party/PartyHeader';
import QueueList from '../components/party/QueueList';
import YouTubePlayer from '../components/party/YouTubePlayer';
import QrPanel from '../components/party/QrPanel';
import RemotePairing from '../components/party/RemotePairing';
import { PhotoSlideshow, PhotoModeration } from '../components/photos/PartyPhotos';
import { useEventPhotos } from '../hooks/useEventPhotos';
import { guestPhotoPath } from '../lib/eventPhotos';

import {
  useRemoteControl,
  type RemoteCommand,
  type RemoteSong,
} from '../hooks/useRemoteControl';

import { Song } from '../data/songs';
import { usePartyQueue } from '../hooks/usePartyQueue';
import { deleteSongFromQueue } from '../lib/queue';

import {
  formatClock,
  formatDuration,
  validDuration,
} from '../lib/duration';

function remoteSong(song: Song): RemoteSong {
  const {
    id,
    title,
    artist,
    duration,
    albumArt,
    addedBy,
  } = song;

  return {
    id,
    title,
    artist: song.source === 'yandex' ? `${artist} · Яндекс (вручную)` : artist,
    duration,
    albumArt,
    addedBy,
  };
}

export default function PartyPage() {
  const gallery = useEventPhotos();
  const joinPath = guestPhotoPath(gallery.key);
  const {
    queue,
    loading,
    error,
    refresh,
  } = usePartyQueue();

  const [finishedIds, setFinishedIds] =
    useState<Set<string>>(() => new Set());

  const [orderedIds, setOrderedIds] =
    useState<string[]>([]);

  const [volume, setVolume] = useState(100);

  const activeQueue = useMemo(() => {
    const songs = queue.filter(
      (song) => !finishedIds.has(song.id)
    );

    const ranks = new Map(
      orderedIds.map((id, rank) => [id, rank])
    );

    return songs.sort(
      (a, b) =>
        (ranks.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
        (ranks.get(b.id) ?? Number.MAX_SAFE_INTEGER)
    );
  }, [queue, finishedIds, orderedIds]);

  const current = activeQueue[0] ?? null;
  const isYandex = current?.source === 'yandex';

  const upcoming = useMemo(
    () => activeQueue.slice(1),
    [activeQueue]
  );

  const [playingState, setPlayingState] =
    useState<{
      id: string | null;
      value: boolean;
    }>({
      id: null,
      value: true,
    });

  const [progressState, setProgressState] =
    useState<{
      id: string | null;
      value: number;
    }>({
      id: null,
      value: 0,
    });

  const [playerDuration, setPlayerDuration] =
    useState<{
      id: string;
      seconds: number;
    } | null>(null);

  const [queueError, setQueueError] =
    useState<string | null>(null);

  const [failedDeletes, setFailedDeletes] =
    useState<
      Map<string, { song: Song; message: string }>
    >(() => new Map());

  const pendingDeletesRef =
    useRef<Set<string>>(new Set());

  const currentIdRef =
    useRef<string | null>(null);

  const currentId = current?.id ?? null;

  currentIdRef.current = currentId;

  const isPlaying = !isYandex && (
    playingState.id === currentId
      ? playingState.value
      : true
  );

  const progress =
    progressState.id === currentId
      ? progressState.value
      : 0;

  const setIsPlaying = useCallback(
    (
      update:
        | boolean
        | ((previous: boolean) => boolean)
    ) => {
      const id = currentIdRef.current;

      setPlayingState((previous) => ({
        id,

        value:
          typeof update === 'function'
            ? update(
                previous.id === id
                  ? previous.value
                  : true
              )
            : update,
      }));
    },
    []
  );

  const setProgress = useCallback(
    (value: number) => {
      setProgressState({
        id: currentIdRef.current,
        value,
      });
    },
    []
  );

  // Удаление песни из Supabase в фоновом режиме.

  const deleteFinishedSong = useCallback(
    async (song: Song) => {
      if (
        pendingDeletesRef.current.has(song.id)
      ) {
        return;
      }

      pendingDeletesRef.current.add(song.id);

      setFailedDeletes((previous) => {
        if (!previous.has(song.id)) {
          return previous;
        }

        const next = new Map(previous);

        next.delete(song.id);

        return next;
      });

      try {
        await deleteSongFromQueue(song.id);

        void refresh();
      } catch (e) {
        setFailedDeletes((previous) => {
          const next = new Map(previous);

          next.set(song.id, {
            song,

            message:
              e instanceof Error
                ? e.message
                : 'Проверьте соединение.',
          });

          return next;
        });
      } finally {
        pendingDeletesRef.current.delete(song.id);
      }
    },
    [refresh]
  );

  // Мгновенное переключение на следующую песню.

  const handleEnded = useCallback(
    (
      song: Song,
      reason: 'ended' | 'next' | 'error' = 'ended'
    ) => {
      if (currentIdRef.current !== song.id) {
        return;
      }

      currentIdRef.current = null;

      if (reason !== 'error') {
        setQueueError(null);
      }

      setFinishedIds((previous) =>
        new Set(previous).add(song.id)
      );

      void deleteFinishedSong(song);
    },
    [deleteFinishedSong]
  );

  // Обработка ошибок YouTube.

  const handlePlayerError = useCallback(
    (song: Song, code: number) => {
      if (currentIdRef.current !== song.id) {
        return;
      }

      if (navigator.onLine && [2, 100, 101, 150].includes(code)) {
        setQueueError(
          `YouTube не смог воспроизвести "${song.title}" (код ${code}). Пропускаю песню.`
        );

        handleEnded(song, 'error');
      } else {
        setIsPlaying(false);

        setQueueError(
          code === 153
            ? 'YouTube 153. Проверьте передачу Referer и настройки браузера.'
            : `Ошибка YouTube (${code}). Проверьте сеть и обновите страницу. Песня сохранена.`
        );
      }
    },
    [handleEnded, setIsPlaying]
  );

  const duration =
    current && !current.isLive
      ? playerDuration?.id === current.id
        ? playerDuration.seconds
        : current.durationSeconds ?? 0
      : 0;

  // Управление с телефона.

  const handleRemoteCommand = (
    command: RemoteCommand
  ): string | null => {
    if (command.action === 'volume') {
      if (isYandex) return 'Громкость Яндекса меняется в его плеере';
      setVolume(command.value);
      return null;
    }

    const song = activeQueue.find(
      (item) => item.id === command.songId
    );

    if (
      !song ||
      pendingDeletesRef.current.has(command.songId)
    ) {
      return 'Песня уже недоступна';
    }

    if (
      command.action === 'play' ||
      command.action === 'pause' ||
      command.action === 'skip'
    ) {
      if (currentIdRef.current !== song.id) {
        return 'Трек уже сменился';
      }

      if (command.action === 'skip') {
        handleEnded(song, 'next');
      } else {
        if (song.source === 'yandex') return 'Управляйте воспроизведением в плеере Яндекса';
        setIsPlaying(command.action === 'play');
      }

      return null;
    }

    if (command.action === 'delete') {
      if (song.id === currentId) {
        if (currentIdRef.current !== song.id) {
          return 'Трек уже сменился';
        }

        handleEnded(song, 'next');
      } else {
        setFinishedIds((previous) =>
          new Set(previous).add(song.id)
        );

        void deleteFinishedSong(song);
      }

      return null;
    }

    if (command.action === 'move') {
      if (currentIdRef.current !== currentId) {
        return 'Трек уже сменился';
      }

      const ids = activeQueue.map(
        (item) => item.id
      );

      const from = ids.indexOf(song.id);
      const to = from + command.direction;

      if (
        from < 1 ||
        to < 1 ||
        to >= ids.length
      ) {
        return 'Дальше переместить нельзя';
      }

      [ids[from], ids[to]] = [ids[to], ids[from]];

      setOrderedIds(ids);

      return null;
    }

    return 'Неизвестная команда';
  };

  const snapshot = useMemo(
    () => ({
      current: current
        ? {
            ...remoteSong(current),
            duration: current.isLive
              ? 'LIVE'
              : formatDuration(duration),
          }
        : null,

      queue: upcoming.map(remoteSong),
      playing: !!current && isPlaying,
      progress,
      duration,
      volume,
      deleteErrors: failedDeletes.size,
    }),
    [
      current,
      duration,
      upcoming,
      isPlaying,
      progress,
      volume,
      failedDeletes.size,
    ]
  );

  const remote = useRemoteControl(
    snapshot,
    handleRemoteCommand
  );

  const progressPercent =
    duration > 0
      ? Math.min(
          100,
          (progress / duration) * 100
        )
      : 0;

  return (
    <div className="relative min-h-screen">

      <Snowfall count={40} />

      <ChristmasLights />

      <div className="relative z-10">

        <PartyHeader
          onLogout={remote.stop}
          joinPath={joinPath}
          connectedCount={Math.max(
            1,
            activeQueue.length + 1
          )}
        />

        <main className="mx-auto max-w-[1800px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">

          <div className="mb-2 flex justify-end">
            <RemotePairing
              session={remote.session}
              status={remote.status}
              phoneConnected={remote.phoneConnected}
              onStart={remote.start}
              onStop={remote.stop}
            />
          </div>

          {/* Заголовок */}

          <div className="animate-fade-up mb-8 text-center">

            <p className="mb-2 inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-gold-300">

              <Snowflake className="h-3.5 w-3.5" />

              Christmas music party

              <Sparkles className="h-3.5 w-3.5" />

            </p>

            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl xl:text-7xl">

              <span className="gold-text">
                Новый год
              </span>

              {' '}

              <span className="text-cream">
                у барашкиных
              </span>

            </h1>

            <p className="mx-auto mt-3 max-w-xl text-sm text-cream/60 sm:text-base">

              Общий новогодний музыкальный стол.
              Каждый сканирует, каждый добавляет —
              музыка не останавливается.

            </p>

          </div>

          <SearchUsage />
          {/* Ошибка очереди */}

          {queueError && (

            <div className="glass mb-4 flex items-center justify-between gap-3 rounded-2xl border-wine-500/40 px-4 py-3">

              <span className="flex items-center gap-2 text-sm text-cream/85">

                <CircleAlert className="h-4 w-4 shrink-0 text-wine-500" />

                {queueError}

              </span>

              <button
                onClick={() => setQueueError(null)}
                className="shrink-0 rounded-full px-2 text-xs font-medium text-cream/50 hover:text-cream"
              >

                Dismiss

              </button>

            </div>

          )}

          {/* Ошибки фонового удаления */}

          {failedDeletes.size > 0 && (

            <div
              className="glass mb-4 rounded-2xl border-wine-500/40 px-4 py-3 text-sm text-cream/85"
              role="alert"
            >

              <div className="flex items-center justify-between gap-3">

                <span className="flex items-center gap-2">

                  <CircleAlert className="h-4 w-4 shrink-0 text-wine-500" />

                  Не удалось синхронизировать удаление песен.
                  Музыка продолжает играть.

                </span>

                <button
                  className="shrink-0 rounded-full bg-gold-400/15 px-3 py-1.5 font-medium text-gold-300 hover:bg-gold-400/25"

                  onClick={() => {
                    failedDeletes.forEach(
                      ({ song }) =>
                        void deleteFinishedSong(song)
                    );
                  }}
                >

                  Повторить удаление

                </button>

              </div>

              {Array.from(
                failedDeletes.values()
              ).map(({ song, message }) => (

                <p
                  key={song.id}
                  className="mt-1 text-xs text-cream/65"
                >

                  {song.title}: {message}

                </p>

              ))}

            </div>

          )}

          {loading ? (

            <div className="glass-strong flex items-center justify-center gap-3 rounded-3xl p-16 text-cream/70">

              <Loader2 className="h-5 w-5 animate-spin text-gold-400" />

              <span>
                Loading the party queue…
              </span>

            </div>

          ) : error ? (

            <div className="glass-strong flex flex-col items-center gap-3 rounded-3xl p-12 text-center">

              <CircleAlert className="h-8 w-8 text-wine-500" />

              <p className="max-w-sm text-cream/80">

                {error}

              </p>

              <button
                onClick={() => refresh()}
                className="mt-1 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-gold-400 to-gold-600 px-5 py-2 text-sm font-semibold text-forest-950 transition hover:brightness-110"
              >

                <RefreshCw className="h-4 w-4" />

                Try again

              </button>

            </div>

          ) : (

            <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[minmax(250px,0.9fr)_minmax(0,1.5fr)_minmax(250px,0.9fr)] xl:items-start">

              {/* Левая колонка */}

              <div className="order-1 min-w-0 space-y-4">

                {current ? (

                  <section className="glass-strong relative overflow-hidden rounded-3xl p-4">

                    <div className="mb-3 flex items-center justify-between gap-2">

                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-300">

                        <span
                          className={`h-2 w-2 rounded-full ${
                            isPlaying
                              ? 'animate-pulse bg-gold-400'
                              : 'bg-cream/40'
                          }`}
                        />

                        {isYandex ? 'Яндекс Музыка · вручную' : isPlaying ? 'Now playing' : 'Paused'}

                      </p>

                      <Music2 className="h-4 w-4 text-gold-400" />

                    </div>

                    <div className="flex min-w-0 items-center gap-3">

                      <img
                        src={current.albumArt}
                        alt=""
                        className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-white/15 sm:h-20 sm:w-20"
                      />

                      <div className="min-w-0 flex-1">

                        <h2 className="truncate font-display text-base font-bold text-cream sm:text-lg">

                          {current.title}

                        </h2>

                        <p className="mt-1 truncate text-sm text-cream/60">

                          {current.artist}

                        </p>

                      </div>

                    </div>

                    {!isYandex && <div className="mt-4">

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">

                        <div
                          className="h-full rounded-full bg-gradient-to-r from-gold-300 to-gold-500 transition-[width] duration-1000 ease-linear"

                          style={{
                            width: `${progressPercent}%`,
                          }}
                        />

                      </div>

                      <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-cream/50">

                        <span>

                          {formatClock(progress)}

                        </span>

                        <span>

                          {current.isLive
                            ? 'LIVE'
                            : formatDuration(duration)}

                        </span>

                      </div>

                    </div>}

                  </section>

                ) : (

                  <section className="glass-strong flex flex-col items-center gap-2 rounded-3xl p-6 text-center">

                    <Snowflake className="h-7 w-7 text-gold-400/70" />

                    <p className="font-display text-lg font-semibold text-cream">

                      Nothing playing

                    </p>

                    <p className="text-xs text-cream/60">

                      The queue is empty.

                    </p>

                  </section>

                )}

                <div>

                  <QueueList
                    queue={upcoming.slice(0, 5)}
                  />

                  {upcoming.length > 5 && (

                    <p className="mt-2 text-center text-xs text-cream/50">

                      + ещё {upcoming.length - 5} песен в очереди

                    </p>

                  )}

                </div>

              </div>

              {/* Центральная колонка */}

              <div className="order-2 flex min-w-0 justify-center">

                <div className="w-full max-w-[760px]">

                  {current ? (

                    <>

                      {isYandex ? (
                        <>
                          <PhotoSlideshow photos={gallery.photos} fallback={current.albumArt} />
                          <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                            <a href={current.yandexUrl} target="_blank" rel="noopener noreferrer" className="rounded-full bg-gradient-to-r from-gold-300 to-gold-500 px-5 py-2 text-sm font-semibold text-forest-950">
                              Открыть трек в Яндекс Музыке
                            </a>
                            <span className="text-center text-xs text-cream/65">Включите песню в официальном плеере и вернитесь к фото. Перед переходом остановите её в Яндексе.</span>
                          </div>
                        </>
                      ) : (
                      <YouTubePlayer

                        trackId={current.id}

                        videoId={current.youtubeId ?? ''}

                        isPlaying={isPlaying}

                        volume={volume}

                        onVolumeChange={setVolume}

                        onEnded={() =>
                          void handleEnded(current)
                        }

                        onError={(code) =>
                          void handlePlayerError(
                            current,
                            code
                          )
                        }

                        onProgress={(seconds) => {
                          if (currentIdRef.current === current.id) setProgress(seconds);
                        }}

                        onDuration={(seconds) => {
                          const actual = validDuration(seconds);

                          if (
                            actual &&
                            currentIdRef.current === current.id &&
                            !current.isLive
                          ) {
                            setPlayerDuration({
                              id: current.id,
                              seconds: actual,
                            });
                          }
                        }}

                        onStateChange={(playing) => {
                          if (currentIdRef.current !== current.id) return;
                          setIsPlaying(playing);

                          if (playing) {
                            setQueueError((message) =>
                              message?.startsWith(
                                'Браузер заблокировал автовоспроизведение'
                              )
                                ? null
                                : message
                            );
                          }
                        }}

                        onAutoplayBlocked={() => {
                          if (currentIdRef.current !== current.id) return;
                          setIsPlaying(false);

                          setQueueError(
                            'Браузер заблокировал автовоспроизведение. Нажмите Play в окне YouTube, чтобы продолжить.'
                          );
                        }}

                      />
                      )}

                      <div className="mt-5 flex items-center justify-center gap-5">

                        {/* Предыдущая песня */}

                        <button
                          type="button"

                          disabled

                          aria-label="Предыдущая песня"

                          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 text-cream/30 opacity-50 cursor-not-allowed"
                        >

                          <SkipBack className="h-5 w-5" />

                        </button>

                        {/* Пауза / воспроизведение */}

                        <button
                          type="button"

                          disabled={isYandex}
                          onClick={() =>
                            setIsPlaying((prev) => !prev)
                          }

                          aria-label={
                            isPlaying
                              ? 'Пауза'
                              : 'Воспроизвести'
                          }

                          className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-gold-300 to-gold-500 text-forest-950 shadow-lg shadow-gold-500/20 transition hover:scale-105 hover:brightness-110 active:scale-95 disabled:opacity-40"
                        >

                          {isPlaying ? (

                            <Pause className="h-6 w-6 fill-current" />

                          ) : (

                            <Play className="ml-1 h-6 w-6 fill-current" />

                          )}

                        </button>

                        {/* Следующая песня */}

                        <button
                          type="button"

                          onClick={() =>
                            void handleEnded(current, 'next')
                          }

                          aria-label="Следующая песня"

                          className="flex h-12 w-12 items-center justify-center rounded-full border border-gold-400/30 text-gold-300 transition hover:bg-gold-400/10 hover:scale-105 active:scale-95"
                        >

                          <SkipForward className="h-5 w-5" />

                        </button>

                      </div>

                    </>

                  ) : (

                    <section className="flex aspect-video w-full flex-col items-center justify-center rounded-3xl border border-white/10 bg-black/50 p-6 text-center">

                      <Music2 className="mb-3 h-10 w-10 text-gold-400/60" />

                      <p className="font-display text-xl text-cream">

                        Музыка скоро начнётся

                      </p>

                      <p className="mt-2 text-sm text-cream/50">

                        Добавьте первую песню через QR-код

                      </p>

                    </section>

                  )}

                </div>

              </div>

              {/* Правая колонка: QR-код */}

              <div className="order-3 min-w-0 md:col-span-2 xl:col-span-1 xl:sticky xl:top-4">

                <QrPanel joinPath={joinPath} />
                <div className="mt-4"><PhotoModeration photos={gallery.photos} ready={gallery.ready} enabled={gallery.enabled}
                  onToggle={() => gallery.setEnabled(v => !v)} onRemove={gallery.remove} onClear={gallery.clear} error={gallery.error} /></div>

              </div>

            </div>

          )}

        </main>

      </div>

    </div>
  );
}