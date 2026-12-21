import { recordSearch } from './usage.mjs';

export const config = {
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip'] }
};

export default async function youtube(request, context) {
  if (request.method !== 'GET') return new Response(null, {status: 405});
  const key = process.env.YOUTUBE_API_KEY?.trim();
  if (!key) return Response.json({}, {status: 503});
  const input = new URL(request.url).searchParams;
  const q = input.get('q')?.trim();
  const id = input.get('id');
  let endpoint, params;
  if (q && q.length <= 160) {
    endpoint = 'search';
    params = {q, part:'snippet', type:'video', videoEmbeddable:'true', maxResults:'30'};
  } else if (id && /^[\w-]{11}(,[\w-]{11}){0,49}$/.test(id)) {
    endpoint = 'videos';
    params = {id, part:'snippet,contentDetails'};
  } else return Response.json({}, {status: 400});

  try {
    const response = await fetch('https://www.googleapis.com/youtube/v3/' + endpoint + '?' +
      new URLSearchParams({...params, key}), {signal: AbortSignal.timeout(8000)});
    if (q && context?.waitUntil) {
      context.waitUntil(recordSearch().catch(() => console.warn('Search usage unavailable')));
    }
    const data = await response.json();
    if (!response.ok) {
      const quota = ['quotaExceeded','dailyLimitExceeded','rateLimitExceeded'].includes(data.error?.errors?.[0]?.reason);
      // Never forward upstream messages, request URLs or credential metadata.
      const allowed = new Set([
        'API_KEY_HTTP_REFERRER_BLOCKED', 'API_KEY_IP_ADDRESS_BLOCKED',
        'API_KEY_SERVICE_BLOCKED', 'API_KEY_INVALID', 'API_KEY_EXPIRED',
        'SERVICE_DISABLED', 'ACCESS_DENIED', 'CONSUMER_INVALID',
        'API_KEY_BLOCKED', 'accessNotConfigured', 'keyInvalid', 'ipRefererBlocked'
      ]);
      const code = data.error?.details?.find(d => allowed.has(d.reason))?.reason
        ?? data.error?.errors?.[0]?.reason;
      const reason = quota ? 'quota' : allowed.has(code) ? code : 'unavailable';
      return Response.json({reason}, {status: quota ? 429 : response.status,
        headers: {'Cache-Control': 'no-store'}});

    }
    return Response.json({items: data.items}, {
      headers: {
        'Cache-Control': 'public, max-age=' + (q ? 86400 : 1800),
        'Netlify-CDN-Cache-Control': 'public, durable, max-age=' + (q ? 86400 : 1800),
        'Netlify-Vary': 'query=q|id'
      }
    });
  } catch {
    return Response.json({}, {status: 502});
  }
}
