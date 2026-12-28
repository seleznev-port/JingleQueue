import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../src/lib/eventPhotos.ts', import.meta.url))],
  bundle: true, write: false, format: 'esm', platform: 'node',
  plugins: [{
    name:'fake-supabase',
    setup(builder) {
      builder.onResolve({filter:/^\.\/supabase$/},()=>({path:'stub',namespace:'test'}));
      builder.onLoad({filter:/.*/,namespace:'test'},()=>({contents:'export const supabase = { channel(...args) { return globalThis.__photoTestChannel(...args); }, removeChannel(...args) { return globalThis.__photoTestRemove(...args); } };'}));
    }
  }]
});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const key = 'a'.repeat(48);
const photo = {id:'12345678-1234-4321-8765-123456789abc',data:'data:image/jpeg;base64,/9j/AA==',name:'Guest',created:0};
test('photo protocol validates event keys, payload sizes and image type',()=>{
  assert.equal(api.photoKeyValid(key),true);
  assert.equal(api.photoKeyValid('public'),false);
  assert.equal(api.guestPhotoPath(key),'/join#photos='+key);
  assert.equal(api.parsePhoto(photo).name,'Guest');
  assert.equal(api.parsePhoto({...photo,data:'data:image/svg+xml;base64,AA=='}),null);
  assert.equal(api.parsePhoto({...photo,data:photo.data+'a'.repeat(api.MAX_PHOTO_DATA)}),null);
  assert.equal(api.parsePhoto({...photo,id:'bad'}),null);
});
function mockAck(ok) {
  let onAck;
  let removed = false;
  globalThis.__photoTestChannel = (topic, config) => {
    assert.equal(topic,'jingle-photo-v1-'+key);
    assert.equal(config.config.broadcast.ack,true);
    return {
      on(type, {event}, callback) { assert.equal(event,'photo-ack'); onAck=callback; return this; },
      subscribe(callback) { callback('SUBSCRIBED'); return this; },
      async send(message) {
        assert.equal(message.event,'photo-upload');
        assert.equal(message.payload.id,photo.id);
        queueMicrotask(()=>onAck({payload:{id:photo.id,ok,message:'Gallery paused'}}));
        return 'ok';
      }
    };
  };
  globalThis.__photoTestRemove = async () => { removed=true; };
  return () => removed;
}
test('sender waits for host acknowledgement and removes channel',async()=>{
  const removed=mockAck(true);
  await api.sendEventPhoto(key,photo);
  assert.equal(removed(),true);
});
test('sender reports host rejection instead of false success',async()=>{
  const removed=mockAck(false);
  await assert.rejects(api.sendEventPhoto(key,photo),/Gallery paused/);
  assert.equal(removed(),true);
});
