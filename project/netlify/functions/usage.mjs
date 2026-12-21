import { getStore } from '@netlify/blobs';

export const config = {
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip'] },
};

export function quotaDay(date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Los_Angeles',
  }).format(date);
}

// Separate anonymous markers avoid lost increments on concurrent searches.
// No queries, credentials or user identifiers are stored.
export async function recordSearch() {
  const store = getStore('youtube-searches');
  await store.set(quotaDay() + '/' + crypto.randomUUID(), '1');
}

export default async function usage(request) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  try {
    const day = quotaDay();
    const { blobs } = await getStore('youtube-searches').list({
      prefix: day + '/',
    });
    return Response.json(
      { day, count: blobs.length },
      {
        headers: {
          'Cache-Control': 'public, max-age=30',
          'Netlify-CDN-Cache-Control': 'public, durable, max-age=30',
        },
      }
    );
  } catch {
    return Response.json({}, { status: 503 });
  }
}
