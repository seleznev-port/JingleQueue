import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { fetchQueue } from '../lib/queue';
import { Song } from '../data/songs';
import { getYouTubeVideoDetails } from '../lib/youtube';
import { formatDuration } from '../lib/duration';

const POLL_INTERVAL = 3000;
const REQUEST_TIMEOUT = 10000;
let nextChannelId = 0;

async function fetchQueueWithTimeout(): Promise<Song[]> {
  const controller = new AbortController();
  let timer: number | undefined;

  try {
    return await Promise.race([
      fetchQueue(controller.signal),
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => {
          reject(new Error('Превышено время ожидания очереди'));
          controller.abort();
        }, REQUEST_TIMEOUT);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      window.clearTimeout(timer);
    }
  }
}

interface UsePartyQueueResult {
  queue: Song[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function usePartyQueue(): UsePartyQueueResult {
  const [queue, setQueue] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [durations, setDurations] = useState<
    Map<string, { seconds: number | null; isLive: boolean }>
  >(() => new Map());

  const refreshPromiseRef = useRef<Promise<void> | null>(null);
  const refreshAgainRef = useRef(false);
  const hasLoadedOnce = useRef(false);
  const mountedRef = useRef(false);

  const refresh = useCallback((): Promise<void> => {
    if (refreshPromiseRef.current) {
      refreshAgainRef.current = true;
      return refreshPromiseRef.current;
    }

    const run = async () => {
      do {
        refreshAgainRef.current = false;

        try {
          const songs = await fetchQueueWithTimeout();

          if (!mountedRef.current) return;

          setQueue((previous) =>
            JSON.stringify(previous) === JSON.stringify(songs)
              ? previous
              : songs
          );

          setError(null);
          hasLoadedOnce.current = true;
        } catch (e) {
          if (!mountedRef.current) return;

          console.warn('Не удалось обновить очередь:', e);

          if (!hasLoadedOnce.current) {
            setError(
              e instanceof Error
                ? e.message
                : 'Something went wrong loading the queue.'
            );
          }
        } finally {
          if (mountedRef.current) {
            setLoading(false);
          }
        }
      } while (
        mountedRef.current &&
        refreshAgainRef.current
      );
    };

    const promise = run().finally(() => {
      refreshPromiseRef.current = null;
    });

    refreshPromiseRef.current = promise;

    return promise;
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    let active = true;

    void refresh();

    // Независимое обновление очереди каждые 3 секунды.

    const interval = window.setInterval(() => {
      if (navigator.onLine && !document.hidden && !refreshPromiseRef.current) {
        void refresh();
      }
    }, POLL_INTERVAL);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refresh();
      }
    };

    const handleReconnect = () => {
      void refresh();
    };

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    window.addEventListener('focus', handleReconnect);
    window.addEventListener('online', handleReconnect);

    const channel = supabase
      .channel(`party-queue-${++nextChannelId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'songs',
        },
        () => {
          if (active) {
            void refresh();
          }
        }
      )
      .subscribe((status) => {
        if (active && status === 'SUBSCRIBED') {
          void refresh();
        }
      });

    return () => {
      active = false;
      mountedRef.current = false;

      window.clearInterval(interval);

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );

      window.removeEventListener('focus', handleReconnect);
      window.removeEventListener('online', handleReconnect);

      void supabase.removeChannel(channel);
    };
  }, [refresh]);

  // Получение настоящей продолжительности песен.

  const videoIds = useMemo(
    () =>
      [
        ...new Set(
          queue
            .filter((song) => song.source !== 'yandex')
            .map((song) => song.youtubeId)
            .filter(Boolean)
        ),
      ]
        .sort()
        .join(','),
    [queue]
  );

  useEffect(() => {
    if (!videoIds) return;

    let cancelled = false;

    async function updateDurations() {
      const details = await getYouTubeVideoDetails(
        videoIds.split(',')
      );

      if (cancelled) return;

      setDurations((previous) => {
        const next = new Map(previous);
        let changed = false;

        for (const [id, video] of details) {
          const old = next.get(id);

          if (
            !old ||
            old.seconds !== video.durationSeconds ||
            old.isLive !== video.isLive
          ) {
            next.set(id, {
              seconds: video.durationSeconds,
              isLive: video.isLive,
            });

            changed = true;
          }
        }

        return changed ? next : previous;
      });
    }

    void updateDurations();

    const timer = window.setInterval(
      () => void updateDurations(),
      65_000
    );

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [videoIds]);

  const hydratedQueue = useMemo(
    () =>
      queue.map((song) => {
        const details = durations.get(song.youtubeId ?? '');

        if (!details) return song;

        return {
          ...song,
          duration: details.isLive
            ? 'LIVE'
            : formatDuration(details.seconds),
          durationSeconds: details.seconds,
          isLive: details.isLive,
        };
      }),
    [queue, durations]
  );

  return {
    queue: hydratedQueue,
    loading,
    error,
    refresh,
  };
}