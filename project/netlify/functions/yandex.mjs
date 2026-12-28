export const config = {
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip'] }
};

function toTrack(item) {
  const artists = Array.isArray(item?.artists)
    ? item.artists.map((artist) => artist?.name).filter(Boolean)
    : [];
  const album = Array.isArray(item?.albums) ? item.albums[0] : null;
  const coverPath = item?.coverUri
    ? String(item.coverUri).split('://').pop()
    : '';
  const cover = coverPath
    ? 'https://' + coverPath.replace('%%', '200x200')
    : '';
  const id = item?.id == null ? '' : String(item.id);
  if (!id || !item?.title) return null;

  return {
    id,
    title: String(item.title),
    artist: artists.join(', ') || 'Неизвестный исполнитель',
    durationSeconds: Number.isFinite(item.durationMs)
      ? Math.round(item.durationMs / 1000)
      : null,
    thumbnailUrl: cover,
    url: album?.id
      ? `https://music.yandex.ru/album/${encodeURIComponent(String(album.id))}/track/${encodeURIComponent(id)}`
      : `https://music.yandex.ru/search?text=${encodeURIComponent(item.title + ' ' + artists.join(' '))}`,
  };
}

export default async function yandex(request) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (query.length < 2 || query.length > 120) {
    return Response.json({ items: [] }, { status: 200 });
  }

  try {
    // Current Yandex Music web API. Legacy /handlers/*.jsx endpoints are retired.
    const endpoint = new URL('https://api.music.yandex.net/search');
    endpoint.searchParams.set('text', query);
    endpoint.searchParams.set('type', 'track');
    endpoint.searchParams.set('page', '0');

    const token = process.env.YANDEX_MUSIC_TOKEN;
    if (!token) {
      return Response.json({
        error: 'Яндекс Музыка ещё не подключена: добавьте YANDEX_MUSIC_TOKEN в переменные окружения Netlify.'
      }, {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const response = await fetch(endpoint, {
      headers: {
        Authorization: `OAuth ${token}`,
        Accept: 'application/json',
        'Accept-Language': 'ru-RU,ru;q=0.9',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
        Origin: 'https://music.yandex.ru',
        Referer: 'https://music.yandex.ru/',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Retpath-Y': 'https://music.yandex.ru/search',
        'X-Yandex-Music-Client': 'YandexMusicWebNext/1.0.0',
        'X-Yandex-Music-Without-Invocation-Info': '1',
      },
      signal: AbortSignal.timeout(9000),
    });

    if (response.status === 429) {
      return Response.json({ items: [] }, { status: 429 });
    }
    if (response.status === 401 || response.status === 403) {
      return Response.json({
        error: 'Яндекс Музыка отклонила авторизацию. Проверьте YANDEX_MUSIC_TOKEN в Netlify.'
      }, {
        status: 502,
        headers: { 'Cache-Control': 'no-store' },
      });
    }
    if (!response.ok) {
      return Response.json({ error: `Яндекс Музыка вернула HTTP ${response.status}.` }, {
        status: 502,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const data = await response.json();
    // The modern API returns result.tracks.results. Keep a fallback for
    // alternate response wrappers, then normalize into the UI's stable shape.
    const tracks =
      data?.result?.tracks?.results ??
      data?.tracks?.results ??
      data?.tracks?.items ??
      [];
    const items = Array.isArray(tracks)
      ? tracks
          .filter((item) => item?.type === 'music' || item?.type == null)
          .slice(0, 20)
          .map((item) => {
            const normalized = {
              ...item,
              albums: Array.isArray(item?.albums) ? item.albums : [],
              artists: Array.isArray(item?.artists) ? item.artists : [],
              coverUri: item?.coverUri || item?.albums?.[0]?.coverUri,
            };
            return toTrack(normalized);
          })
          .filter(Boolean)
      : [];

    return Response.json({ items }, {
      headers: {
        'Cache-Control': 'public, max-age=300',
        'Netlify-CDN-Cache-Control': 'public, durable, max-age=300',
        'Netlify-Vary': 'query=q',
      },
    });
  } catch {
    return Response.json({ error: 'Не удалось связаться с Яндекс Музыкой.' }, {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
