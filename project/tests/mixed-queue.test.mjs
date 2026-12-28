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
    for (const method of ['select', 'eq', 'like', 'order', 'limit', 'maybeSingle', 'single', 'insert', 'abortSignal']) {
      chain[method] = (...args) => { calls.push([method, ...args]); return chain; };
    }
    chain.then = (resolve, reject) => Promise.resolve(responses.shift()).then(resolve, reject);
    assert.equal(table, 'songs');
    return chain;
  };
  return calls;
}

const youtube = {id:'one', youtube_id:'abcdefghijk', title:'Example one', artist:'Test', thumbnail_url:null, added_by:'Guest'};
const legacy = {id:'two', youtube_id:'ym1:42:1:185', title:'Removed provider'};
const migrated = {id:'three', source:'yandex', youtube_id:null, title:'Removed provider'};
const next = { ...youtube, id:'four', youtube_id:'abcdefghij2'};
test('old provider entries are ignored without disturbing YouTube order', async () => {
  const calls = mock([{data:[legacy,youtube,migrated,next,{...youtube,id:'bad',youtube_id:'oops'}],error:null}]);
  const songs = await api.fetchQueue();
  assert.deepEqual(songs.map(s=>s.id),['one','four']);
  assert.equal(songs[0].youtubeId,'abcdefghijk');
  assert.ok(calls.every(c=>c[0]!=='insert'));
});
test('YouTube insert remains compatible with original schema', async () => {
  const calls = mock([{data:null,error:null},{data:{position:5},error:null},{data:youtube,error:null}]);
  await api.addSongToQueue({youtubeId:'abcdefghijk',title:'Example one'});
  const inserted = calls.find(c=>c[0]==='insert')[1];
  assert.equal(inserted.youtube_id,'abcdefghijk');
  assert.equal(inserted.position,6);
  assert.equal('source' in inserted,false);
});
test('duplicates, errors and invalid IDs cannot queue a removed provider', async () => {
  const input={youtubeId:'abcdefghijk',title:'Example'};
  mock([{data:{id:'one'},error:null}]);
  await assert.rejects(api.addSongToQueue(input),api.DuplicateSongError);
  mock([{data:null,error:{code:'XX000', message:'Database unavailable'}}]);
  await assert.rejects(api.addSongToQueue(input), /Database unavailable/);
  const calls=mock([]);
  await assert.rejects(api.addSongToQueue({youtubeId:'ym1:42:1:185',title:'Invalid'}),/Некорректный ID/);
  assert.equal(calls.length,0);
});
