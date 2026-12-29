// Organiser access. ADMIN_PASSWORD is a Cloudflare secret; until it is set (12+ characters) everything stays locked.
import { sendConfirmations } from './email.js';

const enc = new TextEncoder();
const HOURS = 8;
const sha = (s) => crypto.subtle.digest('SHA-256', enc.encode(s));
const same = async (a, b) => crypto.subtle.timingSafeEqual(await sha(a), await sha(b));

async function sign(env, exp) {
  const key = await crypto.subtle.importKey('raw', enc.encode(env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`admin:${exp}`));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function admin(request, env, path, reply) {
  if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12) return reply(503, { error: 'not_set_up' });

  if (path === '/admin/login' && request.method === 'POST') {
    const { success } = await env.LOGIN_LIMITER.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' });
    if (!success) return reply(429, { error: 'too_many' });
    const raw = await request.text();
    let password;
    try { password = raw.length < 2000 && JSON.parse(raw).password; } catch { /* handled below */ }
    if (typeof password !== 'string' || !(await same(password, env.ADMIN_PASSWORD))) return reply(401, { error: 'password' });
    const exp = Date.now() + HOURS * 3600e3;
    return reply(200, { token: `${exp}.${await sign(env, exp)}` });
  }

  const list = path === '/admin/registrations' && request.method === 'GET';
  const send = path === '/admin/send-confirmations' && request.method === 'POST';
  if (list || send) {
    const [, exp, sig] = /^Bearer (\d{13})\.([0-9a-f]{64})$/.exec(request.headers.get('Authorization') || '') || [];
    if (!exp || Number(exp) < Date.now() || !(await same(sig, await sign(env, exp)))) return reply(401, { error: 'login' });
    if (send) {
      // Resend accepts 100 emails per request, which is also the free daily limit.
      const { results: unsent } = await env.DB.prepare('SELECT * FROM meet_greet_2027 WHERE email_sent_at IS NULL ORDER BY created_at, id LIMIT 100').all();
      return reply(200, await sendConfirmations(env, unsent));
    }
    const { results } = await env.DB.prepare('SELECT * FROM meet_greet_2027 ORDER BY created_at DESC, id').all();
    return reply(200, { registrations: results, max: Number(env.MAX_REGISTRATIONS), emailReady: Boolean(env.RESEND_API_KEY?.trim()) });
  }
  return reply(404, { error: 'not_found' });
}
