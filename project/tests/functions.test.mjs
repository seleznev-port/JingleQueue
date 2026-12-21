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
