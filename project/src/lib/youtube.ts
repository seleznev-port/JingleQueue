import { parseIsoDuration } from './duration';

export interface YouTubeResult {
  id: string;
  title: string;
  artist: string;
  thumbnailUrl: string;
  durationSeconds: number | null;
  isLive: boolean;
}

interface Snippet {
  title: string;
  channelTitle: string;
  liveBroadcastContent?: string;
  thumbnails?: Record<string, { url: string } | undefined>;
}

interface SearchResponse {
  items?: {
    id: { videoId?: string };
    snippet: Snippet;
  }[];

  error?: { message?: string };
}

interface DetailsResponse {
  items?: {
    id: string;
    snippet: Snippet;
    contentDetails?: { duration?: string };
  }[];

  error?: { message?: string };
}

function thumbnail(snippet: Snippet): string {
  return (
    snippet.thumbnails?.high?.url ||
    snippet.thumbnails?.medium?.url ||
    snippet.thumbnails?.default?.url ||
    ''
  );
}

const detailsCache = new Map<
  string,
  { value: YouTubeResult | null; expires: number }
>();

const inFlight = new Map<string, Promise<void>>();

const CACHE_MS = 60 * 60 * 1000;
const EMPTY_CACHE_MS = 60 * 1000;

async function fetchDetailsBatch(
  ids: string[]
): Promise<void> {
  const key = import.meta.env.VITE_YOUTUBE_API_KEY;

  const found = new Map<string, YouTubeResult>();

  const controller = new AbortController();

  const timer = window.setTimeout(
    () => controller.abort(),
    6500
  );

  try {
    if (!key) return;

    const params = new URLSearchParams({
      part: 'snippet,contentDetails',
      id: ids.join(','),
      key,
    });

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?${params}`,
      { signal: controller.signal }
    );

    const data: DetailsResponse = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error?.message ||
        'YouTube video details unavailable.'
      );
    }

    for (const item of data.items ?? []) {
      if (!item.snippet || !ids.includes(item.id)) continue;

      const isLive =
        item.snippet.liveBroadcastContent === 'live' ||
        item.snippet.liveBroadcastContent === 'upcoming';

      found.set(item.id, {
        id: item.id,
        title: item.snippet.title,
        artist: item.snippet.channelTitle,
        thumbnailUrl: thumbnail(item.snippet),
        durationSeconds: isLive
          ? null
          : parseIsoDuration(item.contentDetails?.duration),
        isLive,
      });
    }
  } catch (error) {
    console.warn(
      'YouTube video details unavailable:',
      error instanceof Error ? error.name : 'Unknown error'
    );
  } finally {
    window.clearTimeout(timer);

    for (const id of ids) {
      const value = found.get(id) ?? null;

      detailsCache.set(id, {
        value,
        expires:
          Date.now() +
          (value?.durationSeconds ? CACHE_MS : EMPTY_CACHE_MS),
      });
    }
  }
}

export async function getYouTubeVideoDetails(
  videoIds: string[]
): Promise<Map<string, YouTubeResult>> {
  const ids = [
    ...new Set(
      videoIds.filter((id) => /^[\w-]{11}$/.test(id))
    ),
  ];

  const missing = ids.filter(
    (id) =>
      (detailsCache.get(id)?.expires ?? 0) <= Date.now() &&
      !inFlight.has(id)
  );

  for (let offset = 0; offset < missing.length; offset += 50) {
    const batch = missing.slice(offset, offset + 50);

    const promise = fetchDetailsBatch(batch).finally(() => {
      for (const id of batch) {
        inFlight.delete(id);
      }
    });

    for (const id of batch) {
      inFlight.set(id, promise);
    }
  }

  await Promise.all([
    ...new Set(
      ids.map((id) => inFlight.get(id)).filter(Boolean)
    ),
  ]);

  const output = new Map<string, YouTubeResult>();

  for (const id of ids) {
    const cached = detailsCache.get(id)?.value;

    if (cached) {
      output.set(id, cached);
    }
  }

  return output;
}

export async function searchYouTube(
  query: string
): Promise<YouTubeResult[]> {
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;

  if (!apiKey) {
    throw new Error('YouTube API key is missing.');
  }

  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    maxResults: '10',
    q: query,
    key: apiKey,
  });

  const response = await fetch(
    `https://www.googleapis.com/youtube/v3/search?${params}`
  );

  const data: SearchResponse = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message || 'YouTube search failed.'
    );
  }

  const results: YouTubeResult[] = [];

  for (const item of data.items ?? []) {
    if (!item.id?.videoId || !item.snippet) continue;

    results.push({
      id: item.id.videoId,
      title: item.snippet.title,
      artist: item.snippet.channelTitle,
      thumbnailUrl: thumbnail(item.snippet),
      durationSeconds: null,
      isLive:
        item.snippet.liveBroadcastContent === 'live' ||
        item.snippet.liveBroadcastContent === 'upcoming',
    });
  }

  const details = await getYouTubeVideoDetails(
    results.map((result) => result.id)
  );

  return results.map((result) => ({
    ...result,
    durationSeconds:
      details.get(result.id)?.durationSeconds ?? null,
    isLive:
      details.get(result.id)?.isLive ?? result.isLive,
  }));
}