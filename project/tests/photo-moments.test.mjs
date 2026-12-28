import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const {outputFiles} = await build({entryPoints:[fileURLToPath(new URL('../src/lib/photoMoments.ts',import.meta.url))],bundle:true,write:false,format:'esm'});
const { photoMoment, MOMENT_VISIBLE_MS, MOMENT_PAUSE_MS, startPhotoMoments } = await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

test('single images and collages alternate across positions', () => {
  assert.deepEqual(photoMoment(0, 7), { position:'left', collage:false, indices:[0] });
  assert.deepEqual(photoMoment(1, 7), { position:'center', collage:false, indices:[1] });
  assert.deepEqual(photoMoment(2, 7), { position:'right', collage:true, indices:[2,3,4] });
  assert.deepEqual(photoMoment(3, 7).indices, [5]);
  assert.deepEqual(photoMoment(4, 7).indices, [6]);
  assert.deepEqual(photoMoment(5, 7).indices, [0,1,2]);
});
test('empty and small galleries remain safe; the full album is reached', () => {
  assert.deepEqual(photoMoment(2,0).indices,[]);
  assert.deepEqual(photoMoment(2,1).indices,[0]);
  assert.deepEqual(photoMoment(2,2).indices,[0]);
  const seen=new Set(Array.from({length:300},(_,i)=>photoMoment(i,300).indices).flat());
  assert.equal(seen.size,300);
  assert.equal(MOMENT_VISIBLE_MS,12000);
  assert.equal(MOMENT_PAUSE_MS,30000);
});

test('presentation timer alternates show and hide, and cleans up on disable', () => {
  let timerId=0;
  const tasks=new Map(), frames=[];
  const timers={
    set(fn, ms) { tasks.set(++timerId,{fn,ms}); return timerId; },
    clear(id) { tasks.delete(id); },
  };
  const advance=expected=>{
    assert.equal(tasks.size,1);
    const [id,{fn,ms}]=tasks.entries().next().value;
    assert.equal(ms,expected);
    tasks.delete(id);
    fn();
  };
  const stop=startPhotoMoments(frame=>frames.push(frame),timers);
  assert.deepEqual(frames,[0]);
  advance(MOMENT_VISIBLE_MS);
  advance(MOMENT_PAUSE_MS);
  advance(MOMENT_VISIBLE_MS);
  advance(MOMENT_PAUSE_MS);
  assert.deepEqual(frames,[0,null,1,null,2]);
  const stale=tasks.values().next().value.fn;
  stop();
  assert.equal(tasks.size,0);
  stale();
  assert.deepEqual(frames,[0,null,1,null,2]);
});
