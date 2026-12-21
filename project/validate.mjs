import { loadEnv } from 'vite';
const env = loadEnv('production', process.cwd());
const key = env.VITE_SUPABASE_ANON_KEY ?? '';
function publicKey() {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true;
  try {
    return JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role === 'anon';
  } catch { return false; }
}
if (!/^https:\/\/[\w.-]+\/?$/.test(env.VITE_SUPABASE_URL ?? '') || !publicKey()) {
  throw new Error('Provide HTTPS VITE_SUPABASE_URL and public anon or publishable VITE_SUPABASE_ANON_KEY');
}
