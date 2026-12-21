import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface RemoteSong {
  id: string;
  title: string;
  artist: string;
  duration: string;
  albumArt: string;
  addedBy: string;
}

export interface RemoteState {
  current: RemoteSong | null;
  queue: RemoteSong[];
  playing: boolean;
  progress: number;
  duration: number;
  volume: number;
  deleteErrors: number;
}

export type RemoteCommand =
  | { action: 'play' | 'pause' | 'skip'; songId: string }
  | { action: 'delete'; songId: string }
  | { action: 'move'; songId: string; direction: -1 | 1 }
  | { action: 'volume'; value: number };

type Result = {
  id: string;
  ok: boolean;
  message: string;
};

export type RemoteStatus =
  | 'off'
  | 'connecting'
  | 'ready'
  | 'offline';

let cleanup: Promise<unknown> = Promise.resolve();

const SESSION_KEY = 'jingle.remote.session.v1';

// Восстановление подключения после перезагрузки страницы.

function restoreSession(): string | null {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);

    return saved && /^[a-f0-9]{48}$/.test(saved)
      ? saved
      : null;
  } catch {
    return null;
  }
}

function persistSession(session: string | null) {
  try {
    if (session) {
      sessionStorage.setItem(SESSION_KEY, session);
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Пульт продолжит работать до перезагрузки страницы.
  }
}

function isId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[\w-]{1,128}$/.test(value)
  );
}

export function parseCommand(
  payload: unknown
): {
  id: string;
  command: RemoteCommand;
} | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }

  const p = payload as Record<string, unknown>;

  if (!isId(p.id)) return null;

  if (
    p.action === 'volume' &&
    typeof p.value === 'number' &&
    Number.isFinite(p.value) &&
    p.value >= 0 &&
    p.value <= 100
  ) {
    return {
      id: p.id,
      command: {
        action: 'volume',
        value: Math.round(p.value),
      },
    };
  }

  if (!isId(p.songId)) return null;

  if (
    p.action === 'play' ||
    p.action === 'pause' ||
    p.action === 'skip' ||
    p.action === 'delete'
  ) {
    return {
      id: p.id,
      command: {
        action: p.action,
        songId: p.songId,
      },
    };
  }

  if (
    p.action === 'move' &&
    (p.direction === -1 || p.direction === 1)
  ) {
    return {
      id: p.id,
      command: {
        action: 'move',
        songId: p.songId,
        direction: p.direction,
      },
    };
  }

  return null;
}

function makeSession(): string {
  const bytes = crypto.getRandomValues(
    new Uint8Array(24)
  );

  return Array.from(
    bytes,
    (b) => b.toString(16).padStart(2, '0')
  ).join('');
}

export function useRemoteControl(
  snapshot: RemoteState,
  onCommand: (command: RemoteCommand) => string | null
) {
  const [session, setSession] =
    useState<string | null>(restoreSession);

  const [status, setStatus] =
    useState<RemoteStatus>(() =>
      session ? 'connecting' : 'off'
    );

  const [phoneConnected, setPhoneConnected] =
    useState(false);

  const snapshotRef = useRef(snapshot);
  const handlerRef = useRef(onCommand);

  const channelRef =
    useRef<RealtimeChannel | null>(null);

  const readyRef = useRef(false);
  const lastPhoneRef = useRef(0);

  const activeSessionRef =
    useRef<string | null>(session);

  snapshotRef.current = snapshot;
  handlerRef.current = onCommand;

  const start = useCallback(() => {
    const next = makeSession();

    persistSession(next);

    activeSessionRef.current = next;
    readyRef.current = false;
    lastPhoneRef.current = 0;

    setPhoneConnected(false);
    setStatus('connecting');
    setSession(next);
  }, []);

  const stop = useCallback(() => {
    persistSession(null);

    activeSessionRef.current = null;
    readyRef.current = false;
    lastPhoneRef.current = 0;

    setSession(null);
    setStatus('off');
    setPhoneConnected(false);
  }, []);

  const send = useCallback(
    (event: string, payload: object) => {
      const channel = channelRef.current;

      if (!channel || !readyRef.current) return;

      void channel
        .send({
          type: 'broadcast',
          event,
          payload,
        })
        .catch(() => undefined);
    },
    []
  );

  useEffect(() => {
    if (!session) return;

    let alive = true;
    let channel: RealtimeChannel | null = null;

    const seen = new Map<string, Result>();

    const active = () =>
      alive &&
      activeSessionRef.current === session;

    const touch = () => {
      lastPhoneRef.current = Date.now();
      setPhoneConnected(true);
    };

    void cleanup.then(() => {
      if (!active()) return;

      try {
        channel = supabase.channel(
          `jingle-remote-v1-${session}`,
          {
            config: {
              broadcast: {
                ack: true,
                self: false,
              },
            },
          }
        );

        channelRef.current = channel;

        channel.on(
          'broadcast',
          { event: 'hello' },
          () => {
            if (!active() || !readyRef.current) {
              return;
            }

            touch();

            send('state', snapshotRef.current);
          }
        );

        channel.on(
          'broadcast',
          { event: 'command' },
          ({ payload }) => {
            if (!active() || !readyRef.current) {
              return;
            }

            const parsed = parseCommand(payload);

            if (!parsed) return;

            touch();

            const duplicate = seen.get(parsed.id);

            if (duplicate) {
              send('result', duplicate);
              return;
            }

            let error: string | null;

            try {
              error = handlerRef.current(parsed.command);
            } catch {
              error = 'Команда не выполнена';
            }

            const result = {
              id: parsed.id,
              ok: error === null,
              message: error ?? 'Выполнено',
            };

            seen.set(parsed.id, result);

            if (seen.size > 2000) {
              const first = seen.keys().next().value;

              if (first) seen.delete(first);
            }

            send('result', result);
          }
        );

        channel.subscribe((state) => {
          if (!active()) return;

          readyRef.current = state === 'SUBSCRIBED';

          setStatus(
            readyRef.current ? 'ready' : 'offline'
          );

          if (readyRef.current) {
            send('state', snapshotRef.current);
          } else {
            lastPhoneRef.current = 0;
            setPhoneConnected(false);
          }
        });
      } catch {
        if (active()) {
          setStatus('offline');
        }
      }
    });

    const timer = window.setInterval(() => {
      if (!active()) return;

      const connected =
        readyRef.current &&
        Date.now() - lastPhoneRef.current < 8000;

      setPhoneConnected(connected);

      if (connected) {
        send('state', snapshotRef.current);
      }
    }, 2000);

    return () => {
      alive = false;

      window.clearInterval(timer);

      if (channelRef.current === channel) {
        channelRef.current = null;
        readyRef.current = false;
      }

      if (channel) {
        cleanup = supabase
          .removeChannel(channel)
          .catch(() => undefined);
      }
    };
  }, [session, send]);

  useEffect(() => {
    if (
      session &&
      phoneConnected &&
      readyRef.current
    ) {
      send('state', snapshot);
    }
  }, [snapshot, session, phoneConnected, send]);

  return {
    session,
    status,
    phoneConnected,
    start,
    stop,
  };
}