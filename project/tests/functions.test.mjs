import test from 'node:test';
import assert from 'node:assert/strict';
import host from '../netlify/functions/host.mjs';
import youtube from '../netlify/functions/youtube.mjs';

test('host rejects incorrect PIN', async () => {
  process.env.HOST_PIN = '12345';
  const check = body => host(new Request('https://example.test',{method:'POST',body}));
  assert.equal((await check('0')).status,403);
  assert.equal((await check('12345')).status,204);
});

test('YouTube validation, embedding filter, details and quota', async t => {
  process.env.YOUTUBE_API_KEY = 'fake-key';
  const call = query => youtube(new Request('https://example.test/?'+query));
  assert.equal((await call('id=invalid')).status,400);
  t.mock.method(globalThis,'fetch',async target=>{
    const url = new URL(target);
    if(url.searchParams.get('q')==='limit')
      return Response.json({error:{errors:[{reason:'quotaExceeded'}]}},{status:403});
    if(url.pathname.endsWith('/search')) assert.equal(url.searchParams.get('videoEmbeddable'),'true');
    else assert.equal(url.searchParams.get('id'),'abcdefghijk');
    return Response.json({items:[],private:'fake-key'});
  });
  for(const query of ['q=test','id=abcdefghijk'])
    assert.deepEqual(await (await call(query)).json(),{items:[]});
  assert.equal((await call('q=limit')).status,429);
});

test('search returns up to 30 videos and separates CDN keys for 24 hours', async t => {
  process.env.YOUTUBE_API_KEY = 'fake-key';
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(new URL(url).searchParams.get('maxResults'), '30');
    return Response.json({items: []});
  });
  const result = await youtube(new Request('https://example.test/?q=abba'));
  assert.equal(result.headers.get('Netlify-Vary'), 'query=q|id');
  assert.match(result.headers.get('Netlify-CDN-Cache-Control'), /durable, max-age=86400/);
});

test('usage day follows Pacific midnight', async () => {
  const {quotaDay} = await import('../netlify/functions/usage.mjs');
  assert.equal(quotaDay(new Date('2026-12-31T07:59:59Z')), '2026-12-30');
  assert.equal(quotaDay(new Date('2026-12-31T08:00:00Z')), '2026-12-31');
});
