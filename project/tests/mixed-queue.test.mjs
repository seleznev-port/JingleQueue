import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

// Bundle the real queue API with an in-memory Supabase stub; never contact production.
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../src/lib/queue.ts', import.meta.url))],
  bundle: true, write: false, format: 'esm', platform: 'node',
  plugins: [{
    name: 'fake-supabase',
    setup(builder) {
      builder.onResolve({ filter: /^\.\/supabase$/ }, () => ({ path: 'stub', namespace: 'test' }));
      builder.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
        contents: 'export const supabase = { from(...args) { return globalThis.__queueTestFrom(...args); } };',
      }));
    },
  }],
});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));

function mock(responses) {
  const calls = [];
  globalThis.__queueTestFrom = (table) => {
    const chain = {};
    for (const method of ['select', 'eq', 'order', 'limit', 'maybeSingle', 'single', 'insert', 'abortSignal']) {
      chain[method] = (...args) => { calls.push([method, ...args]); return chain; };
    }
    chain.then = (resolve, reject) => Promise.resolve(responses.shift()).then(resolve, reject);
    assert.equal(table, 'songs');
    return chain;
  };
  return calls;
}

const youtube = {id:'one', youtube_id:'abcdefghijk', title:'Example one', artist:'Test', thumbnail_url:null, added_by:'Guest'};
const yandex = {id:'two', youtube_id:null, source:'yandex', yandex_id:'42', yandex_url:'https://music.yandex.ru/album/1/track/42', duration_seconds:185, title:'Example two', artist:'Test', thumbnail_url:null, added_by:'Guest'};
test('old rows and mixed rows share queue order and source identity', async () => {
  mock([{data:[youtube,yandex],error:null}]);
  const songs = await api.fetchQueue();
  assert.equal(songs[0].source,'youtube');
  assert.equal(songs[0].youtubeId,'abcdefghijk');
  assert.equal(songs[1].source,'yandex');
  assert.equal(songs[1].youtubeId,undefined);
  assert.equal(songs[1].duration,'3:05');
});
test('adding a Yandex track does not use a YouTube ID', async () => {
  const calls = mock([{data:null,error:null},{data:{position:5},error:null},{data:yandex,error:null}]);
  await api.addSongToQueue({source:'yandex',yandexId:'42',yandexUrl:yandex.yandex_url,durationSeconds:185,title:'Example two'});
  assert.ok(calls.some(c=>c[0]==='eq' && c[1]==='yandex_id' && c[2]==='42'));
  const inserted = calls.find(c=>c[0]==='insert')[1];
  assert.equal(inserted.youtube_id,null);
  assert.equal(inserted.position,6);
  assert.equal(inserted.source,'yandex');
});
test('YouTube insert remains compatible with original schema', async () => {
  const calls = mock([{data:null,error:null},{data:null,error:null},{data:youtube,error:null}]);
  await api.addSongToQueue({youtubeId:'abcdefghijk',title:'Example one'});
  const inserted = calls.find(c=>c[0]==='insert')[1];
  assert.equal(inserted.youtube_id,'abcdefghijk');
  assert.equal('source' in inserted,false);
});
test('duplicate Yandex and missing migration are handled', async () => {
  const input={source:'yandex',yandexId:'42',yandexUrl:yandex.yandex_url,durationSeconds:185,title:'Example two'};
  mock([{data:{id:'two'},error:null}]);
  await assert.rejects(api.addSongToQueue(input),api.DuplicateSongError);
  mock([{data:null,error:{code:'42703'}}]);
  await assert.rejects(api.addSongToQueue(input), /Supabase/);
});
test('untrusted URLs cannot open another origin', () => {
  assert.equal(api.safeYandexUrl(yandex.yandex_url,'Example','Test'),yandex.yandex_url);
  assert.equal(new URL(api.safeYandexUrl('https://evil.example/','Example','Test')).origin,'https://music.yandex.ru');
});
