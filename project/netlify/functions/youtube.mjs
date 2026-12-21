export const config = {
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip'] }
};

export default async function youtube(request) {
  if (request.method !== 'GET') return new Response(null, {status: 405});
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return Response.json({}, {status: 503});
  const input = new URL(request.url).searchParams;
  const q = input.get('q')?.trim();
  const id = input.get('id');
  let endpoint, params;
  if (q && q.length <= 160) {
    endpoint = 'search';
    params = {q, part:'snippet', type:'video', videoEmbeddable:'true', maxResults:'10'};
  } else if (id && /^[\w-]{11}(,[\w-]{11}){0,49}$/.test(id)) {
    endpoint = 'videos';
    params = {id, part:'snippet,contentDetails'};
  } else return Response.json({}, {status: 400});

  try {
    const response = await fetch('https://www.googleapis.com/youtube/v3/' + endpoint + '?' +
      new URLSearchParams({...params, key}), {signal: AbortSignal.timeout(8000)});
    const data = await response.json();
    if (!response.ok) {
      const quota = ['quotaExceeded','dailyLimitExceeded','rateLimitExceeded'].includes(data.error?.errors?.[0]?.reason);
      return Response.json({}, {status: quota ? 429 : response.status});
    }
    return Response.json({items: data.items}, {
      headers: {'Cache-Control': 'public, max-age=' + (q ? 120 : 1800)}
    });
  } catch {
    return Response.json({}, {status: 502});
  }
}
