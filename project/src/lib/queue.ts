import { supabase } from './supabase';
import { Song } from '../data/songs';

export const DEFAULT_DURATION = '—';

export const FALLBACK_ALBUM_ART =
  'https://images.pexels.com/photos/306864/pexels-photo-306864.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

interface SongRow {
  id: string;
  youtube_id: string;
  title: string;
  artist: string | null;
  thumbnail_url: string | null;
  added_by: string | null;
}

function rowToSong(row: SongRow): Song {
  return {
    id: row.id,
    youtubeId: row.youtube_id,
    title: row.title,
    artist: row.artist ?? 'Unknown artist',
    duration: DEFAULT_DURATION,
    albumArt: row.thumbnail_url || FALLBACK_ALBUM_ART,
    addedBy: row.added_by ?? 'Гость',
  };
}

export async function fetchQueue(
  signal?: AbortSignal
): Promise<Song[]> {
  const query = supabase
    .from('songs')
    .select(
      'id, youtube_id, title, artist, thumbnail_url, added_by'
    )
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

export interface AddSongInput {
  youtubeId: string;
  title: string;
  artist?: string;
  thumbnailUrl?: string;
  addedBy?: string;
}

function friendlyAddError(message: string): string {
  console.error('QUEUE ERROR:', message);

  return message;
}

export async function addSongToQueue(
  input: AddSongInput
): Promise<Song> {
  const {
    data: existing,
    error: dupError,
  } = await supabase
    .from('songs')
    .select('id')
    .eq('youtube_id', input.youtubeId)
    .eq('status', 'queued')
    .maybeSingle();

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
      youtube_id: input.youtubeId,
      title: input.title,
      artist: input.artist ?? null,
      thumbnail_url: input.thumbnailUrl ?? null,
      added_by: input.addedBy ?? 'A guest',
      position: (lastRow?.position ?? 0) + 1,
      status: 'queued',
    })
    .select(
      'id, youtube_id, title, artist, thumbnail_url, added_by'
    )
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