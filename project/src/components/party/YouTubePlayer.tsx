import { useCallback, useEffect, useRef } from 'react';

interface YouTubePlayerProps {
  trackId: string;
  videoId: string;
  isPlaying?: boolean;
  volume?: number;
  onVolumeChange?: (volume: number) => void;
  onReady?: () => void;
  onEnded?: () => void;
  onError?: (code: number) => void;
  onProgress?: (seconds: number) => void;
  onDuration?: (seconds: number) => void;
  onStateChange?: (playing: boolean) => void;
  onAutoplayBlocked?: () => void;
}

interface IFramePlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: () => void;
            onStateChange?: (event: { data: number }) => void;
            onError?: (event: { data: number }) => void;
            onAutoplayBlocked?: () => void;
          };
        }
      ) => IFramePlayer;
      PlayerState: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export default function YouTubePlayer(props: YouTubePlayerProps) {
  const { trackId, videoId, isPlaying = true, volume } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<IFramePlayer | null>(null);
  const readyRef = useRef(false);
  const loadedTrackRef = useRef<string | null>(null);
  const loadedVideoRef = useRef<string | null>(null);
  const startedRef = useRef(false);
  const lastDurationRef = useRef(0);
  const handledRef = useRef(false);
  const callbacksRef = useRef({ ...props, isPlaying });
  callbacksRef.current = { ...props, isPlaying };

  const syncPlayer = useCallback(() => {
    const player = playerRef.current;
    if (!player || !readyRef.current) return;

    const next = callbacksRef.current;
    if (
      loadedTrackRef.current !== next.trackId ||
      loadedVideoRef.current !== next.videoId
    ) {
      loadedTrackRef.current = next.trackId;
      loadedVideoRef.current = next.videoId;
      startedRef.current = false;
      lastDurationRef.current = 0;
      handledRef.current = false;

      if (next.isPlaying) player.loadVideoById(next.videoId);
      else player.cueVideoById(next.videoId);
      return;
    }

    if (next.isPlaying) {
      if (player.getPlayerState() !== window.YT?.PlayerState.PLAYING)
        player.playVideo();
    } else if (
      player.getPlayerState() !== window.YT?.PlayerState.PAUSED &&
      player.getPlayerState() !== window.YT?.PlayerState.ENDED
    ) {
      player.pauseVideo();
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    readyRef.current = false;
    startedRef.current = false;
    lastDurationRef.current = 0;
    handledRef.current = false;

    const isCurrentTrack = () =>
      !cancelled &&
      readyRef.current &&
      loadedTrackRef.current === callbacksRef.current.trackId &&
      loadedVideoRef.current === callbacksRef.current.videoId;

    const createPlayer = () => {
      if (
        cancelled ||
        !containerRef.current ||
        !window.YT?.Player ||
        playerRef.current
      ) return;

      const initial = callbacksRef.current;
      loadedTrackRef.current = initial.trackId;
      loadedVideoRef.current = initial.videoId;
      const element = document.createElement('div');
      containerRef.current.replaceChildren(element);

      playerRef.current = new window.YT.Player(element, {
        videoId: initial.videoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (cancelled) return;
            readyRef.current = true;
            const v = callbacksRef.current.volume;

            if (
              typeof v === 'number' &&
              typeof playerRef.current?.setVolume === 'function'
            ) {
              playerRef.current.setVolume(v);
            }

            syncPlayer();
            callbacksRef.current.onReady?.();
          },
          onStateChange: ({ data }) => {
            if (!window.YT || !isCurrentTrack()) return;

            if (data === window.YT.PlayerState.PLAYING) {
              startedRef.current = true;
              callbacksRef.current.onStateChange?.(true);
            } else if (data === window.YT.PlayerState.PAUSED) {
              if (startedRef.current)
                callbacksRef.current.onStateChange?.(false);
            } else if (data === window.YT.PlayerState.ENDED) {
              if (!startedRef.current || handledRef.current) return;
              handledRef.current = true;
              callbacksRef.current.onEnded?.();
            }
          },
          onError: ({ data }) => {
            if (
              cancelled ||
              loadedTrackRef.current !== callbacksRef.current.trackId ||
              loadedVideoRef.current !== callbacksRef.current.videoId ||
              handledRef.current
            ) return;

            handledRef.current = navigator.onLine && [2, 100, 101, 150].includes(data);
            callbacksRef.current.onError?.(data);
          },
          onAutoplayBlocked: () => {
            if (!isCurrentTrack()) return;
            callbacksRef.current.onAutoplayBlocked?.();
          },
        },
      });
    };

    const reportFailure = () => {
      if (!cancelled && !readyRef.current) callbacksRef.current.onError?.(-1);
    };
    const timeout = window.setTimeout(reportFailure, 15000);
    const previousCallback = window.onYouTubeIframeAPIReady;
    const readyCallback = () => {
      previousCallback?.();
      createPlayer();
    };

    if (window.YT?.Player) {
      createPlayer();
    } else {
      window.onYouTubeIframeAPIReady = readyCallback;

      if (
        !document.querySelector(
          'script[src="https://www.youtube.com/iframe_api"]'
        )
      ) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.onerror = () => {
          script.remove();
          window.clearTimeout(timeout);
          reportFailure();
        };
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      readyRef.current = false;

      if (window.onYouTubeIframeAPIReady === readyCallback) {
        window.onYouTubeIframeAPIReady = previousCallback;
      }

      playerRef.current?.destroy();
      playerRef.current = null;
      loadedTrackRef.current = null;
      loadedVideoRef.current = null;
    };
  }, [syncPlayer]);

  useEffect(() => {
    syncPlayer();
  }, [trackId, videoId, isPlaying, syncPlayer]);

  useEffect(() => {
    if (
      readyRef.current &&
      typeof volume === 'number' &&
      typeof playerRef.current?.setVolume === 'function'
    ) {
      playerRef.current.setVolume(volume);
    }
  }, [volume]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const player = playerRef.current;

      if (
        !readyRef.current ||
        !player ||
        !startedRef.current ||
        loadedTrackRef.current !== callbacksRef.current.trackId ||
        loadedVideoRef.current !== callbacksRef.current.videoId
      ) return;

      if (typeof player.getVolume === 'function') {
        const actualVolume = player.getVolume();

        if (
          Number.isFinite(actualVolume) &&
          actualVolume !== callbacksRef.current.volume
        ) {
          callbacksRef.current.onVolumeChange?.(actualVolume);
        }
      }

      const time = player.getCurrentTime();

      if (Number.isFinite(time))
        callbacksRef.current.onProgress?.(time);

      if (typeof player.getDuration === 'function') {
        const duration = Math.floor(player.getDuration());

        if (
          Number.isFinite(duration) &&
          duration > 0 &&
          duration !== lastDurationRef.current
        ) {
          lastDurationRef.current = duration;
          callbacksRef.current.onDuration?.(duration);
        }
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="overflow-hidden rounded-[28px]">
      <div
        ref={containerRef}
        className="aspect-video w-full [&_iframe]:h-full [&_iframe]:w-full [&_iframe]:border-0"
      />
    </div>
  );
}