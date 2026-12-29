// POST /meet-greet saves one registration until MAX_PEOPLE (children included) is reached; GET only says whether it is still open. Entries can only be read through /admin (see admin.js).
import { admin } from './admin.js';
import { sendConfirmations } from './email.js';

const text = (min, max) => (v) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s.length >= min && s.length <= max ? s : null;
};
const oneOf = (...options) => (v) => (options.includes(v) ? v : null);

const FIELDS = {
  name: text(2, 120),
  gender: oneOf('Male', 'Female'),
  email: (v) => { const s = text(5, 200)(v); return s && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null; },
  phone: (v) => { const s = text(6, 30)(v); return s && /^[+()\d\s/.-]+$/.test(s) && s.replace(/\D/g, '').length >= 6 ? s : null; },
  travel_from: text(2, 200),
  travel_mode: text(2, 500),
  diet: oneOf('Non Vegetarian', 'Vegetarian'),
  children: (v) => { const s = oneOf('0', '1', '2', '3')(v); return s === null ? null : Number(s); },
  nri_tdp_member: oneOf('Yes', 'No'),
};
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const PEOPLE = 'SELECT coalesce(sum(1 + children), 0) AS n FROM meet_greet_2027';
const placesLeft = async (env) => Math.max(0, Number(env.MAX_PEOPLE) - await env.DB.prepare(PEOPLE).first('n'));

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin');
    const allowed = env.ALLOWED_ORIGINS.split(',').includes(origin);
    const headers = { Vary: 'Origin', 'Cache-Control': 'no-store' };
    if (allowed) headers['Access-Control-Allow-Origin'] = origin;
    const reply = (status, body) => Response.json(body, { status, headers });

    const path = new URL(request.url).pathname;
    const isAdmin = path.startsWith('/admin/');
    if (path !== '/meet-greet' && !isAdmin) return reply(404, { error: 'not_found' });
    if (!allowed) return reply(403, { error: 'origin' });
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: { ...headers, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400' },
      });
    }
    if (isAdmin) return admin(request, env, path, reply);
    if (request.method === 'GET') {
      return reply(200, { open: await placesLeft(env) > 0 });
    }
    if (request.method !== 'POST') return reply(405, { error: 'method' });

    const { success } = await env.LIMITER.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' });
    if (!success) return reply(429, { error: 'too_many' });

    const raw = await request.text();
    if (raw.length > 8000) return reply(413, { error: 'too_large' });
    let body;
    try { body = JSON.parse(raw); } catch { return reply(400, { error: 'json' }); }
    if (!body || typeof body !== 'object') return reply(400, { error: 'json' });
    if (body.website) return reply(200, { ok: true }); // hidden field: only bots fill it in

    const row = {};
    const invalid = [];
    for (const [key, check] of Object.entries(FIELDS)) {
      row[key] = check(body[key]);
      if (row[key] === null) invalid.push(key);
    }
    if (body.consent !== true) invalid.push('consent');
    if (invalid.length) return reply(422, { error: 'invalid', fields: invalid });
    if (!UUID.test(body.id)) return reply(400, { error: 'id' });

    const keys = Object.keys(FIELDS);
    try {
      // The page reuses its id when it retries, so a lost reply never creates a second entry.
      const saved = await env.DB.prepare(
        `INSERT INTO meet_greet_2027 (id, ${keys.join(', ')}) SELECT ?${', ?'.repeat(keys.length)}
         WHERE (${PEOPLE}) + ? <= ? ON CONFLICT(id) DO NOTHING`,
      ).bind(body.id, ...keys.map((k) => row[k]), 1 + row.children, Number(env.MAX_PEOPLE)).run();
      if (saved.meta.changes !== 1) {
        // Either a retry of an entry that is already saved, or not enough places are left.
        const known = await env.DB.prepare('SELECT 1 AS x FROM meet_greet_2027 WHERE id = ?').bind(body.id).first();
        if (!known) return reply(409, { error: 'full', left: await placesLeft(env) });
      }
      // Runs after the reply: an email problem never affects the registration, and /admin can send it later.
      if (saved.meta.changes === 1) ctx.waitUntil(sendConfirmations(env, [{ ...row, id: body.id }]).catch((err) => console.error('email failed', err.message)));
    } catch (err) {
      console.error('insert failed', err.message);
      return reply(500, { error: 'storage' });
    }
    return reply(200, { ok: true });
  },
};
