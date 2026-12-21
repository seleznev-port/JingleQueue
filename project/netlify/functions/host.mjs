export const config = {
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ['ip'] }
};

export default async function host(request) {
  if (request.method !== 'POST') return new Response(null, {status: 405});
  const pin = process.env.HOST_PIN;
  if (!pin || !/^\d{5}$/.test(pin)) return new Response(null, {status: 503});
  return new Response(null, {status: await request.text() === pin ? 204 : 403});
}
