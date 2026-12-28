import { supabase } from './supabase';
import { Song } from '../data/songs';
import { formatDuration } from './duration';

export const DEFAULT_DURATION = '—';

export const FALLBACK_ALBUM_ART =
  'https://images.pexels.com/photos/306864/pexels-photo-306864.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

interface SongRow {
  id: string;
  youtube_id: string | null;
  source?: 'youtube' | 'yandex';
  yandex_id?: string | null;
  yandex_url?: string | null;
  duration_seconds?: number | null;
  title: string;
  artist: string | null;
  thumbnail_url: string | null;
  added_by: string | null;
}

function rowToSong(row: SongRow): Song {
  return {
    id: row.id,
    source: row.source === 'yandex' ? 'yandex' : 'youtube',
    youtubeId: row.youtube_id ?? undefined,
    yandexId: row.yandex_id ?? undefined,
    yandexUrl: row.source === 'yandex'
      ? safeYandexUrl(row.yandex_url, row.title, row.artist ?? '')
      : undefined,
    title: row.title,
    artist: row.artist ?? 'Unknown artist',
    duration: row.source === 'yandex' ? formatDuration(row.duration_seconds ?? null) : DEFAULT_DURATION,
    durationSeconds: row.source === 'yandex' ? row.duration_seconds ?? null : undefined,
    albumArt: row.thumbnail_url || FALLBACK_ALBUM_ART,
    addedBy: row.added_by ?? 'Гость',
  };
}

// Stored queue URLs may come from untrusted clients. Only allow the official site.
export function safeYandexUrl(value: string | null | undefined, title: string, artist: string): string {
  try {
    const url = new URL(value ?? '');
    if (url.origin === 'https://music.yandex.ru' && !url.username && !url.password &&
        (/^\/album\/\d+\/track\/\d+$/.test(url.pathname) || url.pathname === '/search')) {
      return url.href;
    }
  } catch {
    // Fall back to an official search link.
  }
  return 'https://music.yandex.ru/search?text=' + encodeURIComponent(title + ' ' + artist);
}

export async function fetchQueue(
  signal?: AbortSignal
): Promise<Song[]> {
  const query = supabase
    .from('songs')
    // The old schema also works until the additive migration is applied.
    .select('*')
    .eq('status', 'queued')
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });

  const { data, error } = await (
    signal ? query.abortSignal(signal) : query
  );

  if (error) {
    throw new Error(
      'Could not load the party queue. Please try again.'
    );
  }

  return (data ?? []).map(rowToSong);
}

export class DuplicateSongError extends Error {
  constructor() {
    super('This song is already in the queue.');

    this.name = 'DuplicateSongError';
  }
}

export type AddSongInput = {
  title: string;
  artist?: string;
  thumbnailUrl?: string;
  addedBy?: string;
} & (
  | { source?: 'youtube'; youtubeId: string }
  | { source: 'yandex'; yandexId: string; yandexUrl: string; durationSeconds: number | null }
);

function friendlyAddError(message: string): string {
  console.error('QUEUE ERROR:', message);

  return message;
}

export async function addSongToQueue(
  input: AddSongInput
): Promise<Song> {
  const isYandex = input.source === 'yandex';
  const identity = isYandex ? input.yandexId : input.youtubeId;
  const {
    data: existing,
    error: dupError,
  } = await supabase
    .from('songs')
    .select('id')
    .eq(isYandex ? 'yandex_id' : 'youtube_id', identity)
    .eq('status', 'queued')
    .limit(1)
    .maybeSingle();

  if (isYandex && (dupError?.code === '42703' || dupError?.code === 'PGRST204')) {
    throw new Error('Очередь Яндекс Музыки ещё не подключена в Supabase.');
  }

  if (dupError) {
    throw new Error(
      friendlyAddError(dupError.message)
    );
  }

  if (existing) {
    throw new DuplicateSongError();
  }

  const {
    data: lastRow,
    error: posError,
  } = await supabase
    .from('songs')
    .select('position')
    .eq('status', 'queued')
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (posError) {
    throw new Error(
      friendlyAddError(posError.message)
    );
  }

  const {
    data: inserted,
    error: insertError,
  } = await supabase
    .from('songs')
    .insert({
      ...(isYandex ? {
        source: 'yandex',
        youtube_id: null,
        yandex_id: input.yandexId,
        yandex_url: safeYandexUrl(input.yandexUrl, input.title, input.artist ?? ''),
        duration_seconds: input.durationSeconds,
      } : { youtube_id: input.youtubeId }),
      title: input.title,
      artist: input.artist ?? null,
      thumbnail_url: input.thumbnailUrl ?? null,
      added_by: input.addedBy ?? 'A guest',
      position: (lastRow?.position ?? 0) + 1,
      status: 'queued',
    })
    .select('*')
    .single();

  if (insertError) {
    if (insertError.code === '23505') {
      throw new DuplicateSongError();
    }

    throw new Error(
      friendlyAddError(insertError.message)
    );
  }

  return rowToSong(inserted);
}

export async function deleteSongFromQueue(
  songId: string
): Promise<void> {
  const { data, error } = await supabase
    .from('songs')
    .delete()
    .eq('id', songId)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('DELETE SONG ERROR:', error);

    throw new Error(error.message);
  }

  if (!data) {
    const {
      data: remaining,
      error: verifyError,
    } = await supabase
      .from('songs')
      .select('id')
      .eq('id', songId)
      .maybeSingle();

    if (verifyError) {
      throw new Error(verifyError.message);
    }

    if (remaining) {
      throw new Error(
        'Supabase не удалил песню. Проверьте права DELETE для таблицы songs.'
      );
    }
  }
}

export function extractYoutubeId(
  url: string
): string | null {
  const match = url
    .trim()
    .match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/i);

  return match ? match[1] : null;
}