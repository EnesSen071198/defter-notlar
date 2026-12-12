// Noteberry bildirim sunucusu (Cloudflare Worker, ücretsiz plan).
// 1) POST /ping {sid,nid,prev}: ortak nottaki değişikliği sunucudaki gerçek veriyle karşılaştırır, ilgililere push gönderir.
// 2) Her 5 dakikada (cron): zamanı gelen hatırlatıcılar ve ortak görevler.
const PROJECT = 'defter-notlar';
const clean = t => String(t || '').replace(/@\S+/g, '').trim();
const when = (t, L = 'tr', tz) => { const o = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }; try { return new Date(t).toLocaleString(L === 'en' ? 'en-GB' : 'tr-TR', { ...o, timeZone: tz || 'Europe/Istanbul' }); } catch (e) { return new Date(t).toLocaleString('tr-TR', { ...o, timeZone: 'Europe/Istanbul' }); } };
// Bildirim metni alıcının diline göre: msg ya sabit nesne ya da (dil, saat dilimi) => nesne
const tx = (L, tr, en) => L === 'en' ? en : tr;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };

// ---- Google erişim anahtarı (servis hesabıyla imzalı JWT) ----
let tokCache = null;
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const b64uStr = s => b64u(new TextEncoder().encode(s));
async function accessToken(env) {
  if (env.TEST) return 'owner';
  if (tokCache && tokCache.exp > Date.now() + 60000) return tokCache.t;
  const sa = JSON.parse(env.FB_SA);
  const now = Math.floor(Date.now() / 1000);
  const head = b64uStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64uStr(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + body));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + head + '.' + body + '.' + b64u(sig) });
  const j = await r.json(); if (!j.access_token) throw new Error('token: ' + JSON.stringify(j));
  tokCache = { t: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return tokCache.t;
}

// ---- Firestore REST ----
const dv = v => v == null ? null : 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null
  : 'timestampValue' in v ? Date.parse(v.timestampValue) : 'mapValue' in v ? dm(v.mapValue.fields) : 'arrayValue' in v ? (v.arrayValue.values || []).map(dv) : null;
const dm = f => { const o = {}; for (const k in f || {}) o[k] = dv(f[k]); return o; };
const ev = x => typeof x === 'number' ? (Number.isInteger(x) ? { integerValue: String(x) } : { doubleValue: x }) : typeof x === 'boolean' ? { booleanValue: x } : { stringValue: String(x) };
function fsApi(env) {
  const base = (env.FS_BASE || 'https://firestore.googleapis.com') + `/v1/projects/${PROJECT}/databases/(default)/documents`;
  const call = async (url, opt = {}) => { const r = await fetch(url, { ...opt, headers: { Authorization: 'Bearer ' + await accessToken(env), 'Content-Type': 'application/json' } }); if (r.status === 404) return null; if (!r.ok) throw new Error(r.status + ' ' + await r.text()); return r.json(); };
  return {
    get: async p => { const d = await call(base + '/' + p); return d ? dm(d.fields) : null; },
    set: (p, o) => { const fields = {}; for (const k in o) fields[k] = ev(o[k]); return call(base + '/' + p, { method: 'PATCH', body: JSON.stringify({ fields }) }); },
    del: p => call(base + '/' + p, { method: 'DELETE' }),
    // parent: '' (kök) ya da 'spaces/x'; q: structuredQuery
    query: async (parent, q) => (await call(base + (parent ? '/' + parent : '') + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: q }) }) || []).filter(x => x.document).map(x => ({ path: x.document.name.split('/documents/')[1], data: dm(x.document.fields) })),
  };
}

// ---- Push gönder ----
let lastErr = '';
async function push(env, db, targets, msg) {
  const emails = [...new Set(targets.emails || [])].filter(Boolean), uids = [...new Set(targets.uids || [])].filter(Boolean);
  const docs = [];
  for (const [field, list] of [['email', emails], ['uid', uids]]) for (let i = 0; i < list.length; i += 10)
    docs.push(...await db.query('', { from: [{ collectionId: 'pushTokens' }], where: { fieldFilter: { field: { fieldPath: field }, op: 'IN', value: { arrayValue: { values: list.slice(i, i + 10).map(ev) } } } } }));
  // Noteberry uygulaması kayıtlı olan kişiye Chrome üzerinden ikinci bildirim gitmesin
  const nat = new Set(docs.filter(d => d.data.kind === 'android').map(d => d.data.uid));
  const tokMap = new Map(docs.filter(d => d.data.kind === 'android' || !nat.has(d.data.uid)).map(d => [d.path.split('/')[1], d.data]));
  const tokens = [...tokMap.keys()];
  const sent = [];
  await Promise.all(tokens.map(async token => {
    const td = tokMap.get(token) || {}, m = typeof msg === 'function' ? msg(td.lang === 'en' ? 'en' : 'tr', td.tz) : msg;
    const r = await fetch((env.FCM_BASE || 'https://fcm.googleapis.com') + `/v1/projects/${PROJECT}/messages:send`, { method: 'POST', headers: { Authorization: 'Bearer ' + await accessToken(env), 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { token, data: { title: m.title, body: m.body || '', tag: m.tag || '', url: m.url || './' }, android: { priority: 'HIGH', ttl: '86400s' }, webpush: { headers: { Urgency: 'high', TTL: '86400' } } } }) });
    if (r.ok) { sent.push(token); return; }
    const tx = await r.text(); lastErr = r.status + ' ' + tx.slice(0, 200);
    if (r.status === 404 || /UNREGISTERED|INVALID_ARGUMENT/.test(tx)) await db.del('pushTokens/' + token).catch(() => {});
  }));
  return sent;
}

// ---- Ortak not değişikliği ----
async function onPing(env, { sid, nid, prev }) {
  if (!/^[\w-]{1,80}$/.test(sid || '') || !/^[\w-]{1,80}$/.test(nid || '')) return { err: 'bad' };
  const db = fsApi(env);
  const [after, sp] = await Promise.all([db.get(`spaces/${sid}/notes/${nid}`), db.get('spaces/' + sid)]);
  if (!after || !sp || after.deletedAt) return { n: 0 };
  // yalnızca son 2 dakikada değişmiş notlar (eski bir notu tekrar tekrar tetiklemeyi engeller)
  if (!(after.updated > Date.now() - 120000)) return { n: 0, old: true };
  const before = prev && typeof prev === 'object' ? prev : null;
  const actor = after.updatedBy || {}, who = actor.name || '', spn = sp.name || '';
  const W = L => who || tx(L, 'Biri', 'Someone'), SP = L => spn || tx(L, 'Ortak alan', 'Shared space');
  const others = (sp.members || []).filter(e => e !== actor.email);
  const url = './?note=' + nid, jobs = [];
  const P = (t, m) => jobs.push(push(env, db, t, m));
  if (!before) {
    if (after.created > Date.now() - 600000) P({ emails: others }, L => ({ title: `${SP(L)}: ${W(L)} ${tx(L, 'not ekledi', 'added a note')}`, body: after.title || '', tag: 'n-' + nid, url }));
  } else {
    (after.blocks || []).forEach((b, bi) => {
      if (!b || b.type !== 'check') return;
      const ob = (before.blocks || [])[bi] || {};
      (b.items || []).forEach(it => {
        const oi = (ob.items || []).find(x => x.t === it.t);
        if (it.d && oi && !oi.d) {
          // görevi atayan, notu oluşturan ve görev atanan kişi (tamamlayan hariç) haberdar olur
          const to = [it.asBy, after.createdBy?.email, it.as].filter(e => e && e !== actor.email);
          if (to.length) P({ emails: to }, L => ({ title: `✅ ${it.dBy || W(L)} ${tx(L, 'görevi tamamladı', 'completed a task')}`, body: `${clean(it.t)} · ${SP(L)}`, tag: 'done-' + nid + it.t, url }));
        }
        if (it.as && it.as !== actor.email && !it.d && (!oi || oi.as !== it.as))
          P({ emails: [it.as] }, L => ({ title: `📌 ${W(L)} ${tx(L, 'sana görev atadı', 'assigned you a task')}`, body: `${clean(it.t)} · ${SP(L)}`, tag: 'as-' + nid + it.t, url }));
      });
    });
    if (after.ok && !before.ok && after.createdBy?.email && after.createdBy.email !== actor.email)
      P({ emails: [after.createdBy.email] }, L => ({ title: `✅ ${after.okBy || W(L)} ${tx(L, 'tamamladı', 'completed')}`, body: `${after.title || tx(L, 'Görev', 'Task')} · ${SP(L)}`, tag: 'ok-' + nid, url }));
    if (after.due && after.due !== before.due)
      P({ emails: others }, (L, tz) => ({ title: `📅 ${W(L)} ${tx(L, 'takvime ekledi', 'added to the calendar')}`, body: `${after.title || tx(L, 'Görev', 'Task')} · ${when(after.due, L, tz)} · ${SP(L)}`, tag: 'due-' + nid, url }));
  }
  lastErr = '';
  const r = await Promise.all(jobs);
  const out = { n: r.flat().length, jobs: jobs.length };
  await db.set('pushState/lastPing', { at: Date.now(), nid, jobs: jobs.length, sent: out.n, err: lastErr || '-' }).catch(() => {});
  return out;
}

// ---- Zamanlanmış hatırlatıcılar ----
const step = (t, r) => { const d = new Date(t); if (r === 'd') d.setDate(d.getDate() + 1); else if (r === 'w') d.setDate(d.getDate() + 7); else if (r === 'm') d.setMonth(d.getMonth() + 1); return d.getTime(); };
async function reminders(env, now = Date.now()) {
  const db = fsApi(env);
  const st = await db.get('pushState/cron');
  const from = Math.max(st?.last || 0, now - 30 * 60000);
  const due = (at, rep) => { let t = at, i = 0; if (rep) while (step(t, rep) <= now && i++ < 2000) t = step(t, rep); return t > from && t <= now; };
  const jobs = [];
  for (const m of await db.query('', { from: [{ collectionId: 'meta', allDescendants: true }] })) {
    const uid = m.path.split('/')[1], rem = m.data.rem || {};
    for (const id in rem) {
      const r = rem[id]; if (!r || !r.at || (!r.rep && r.ok) || !due(r.at, r.rep)) continue;
      const n = await db.get(`users/${uid}/notes/${id}`);
      if (n && (n.deletedAt || n.gone)) continue;
      jobs.push(push(env, db, { uids: [uid] }, L => ({ title: '⏰ ' + (n?.title || tx(L, 'Hatırlatıcı', 'Reminder')), body: tx(L, 'Zamanı geldi', 'It’s time'), tag: 'rem-' + id, url: './?note=' + id })));
    }
  }
  for (const s of await db.query('', { from: [{ collectionId: 'spaces' }] })) {
    const sid = s.path.split('/')[1];
    for (const n of await db.query('spaces/' + sid, { from: [{ collectionId: 'notes' }], where: { fieldFilter: { field: { fieldPath: 'due' }, op: 'GREATER_THAN', value: { integerValue: '0' } } } })) {
      const d = n.data, nid = n.path.split('/')[3];
      if (d.deletedAt || (!d.dueRep && d.ok) || !due(d.due, d.dueRep)) continue;
      jobs.push(push(env, db, { emails: s.data.members || [] }, L => ({ title: '⏰ ' + (s.data.name || tx(L, 'Ortak alan', 'Shared space')) + ': ' + (d.title || tx(L, 'Görev', 'Task')), body: tx(L, 'Zamanı geldi', 'It’s time'), tag: 'due-' + nid, url: './?note=' + nid })));
    }
  }
  const r = await Promise.all(jobs);
  await db.set('pushState/cron', { last: now });
  return { n: r.flat().length };
}

export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const url = new URL(req.url);
    if (req.method === 'POST' && url.pathname === '/ping') {
      let b = {}; try { b = await req.json(); } catch (e) {}
      try { return Response.json(await onPing(env, b), { headers: cors }); } catch (e) { return Response.json({ err: String(e.message || e).slice(0, 200) }, { status: 500, headers: cors }); }
    }
    if (url.pathname === '/health') {
      try { const db = fsApi(env); const st = await db.get('pushState/cron'); const lp = await db.get('pushState/lastPing'); const toks = await db.query('', { from: [{ collectionId: 'pushTokens' }] });
        return new Response('Noteberry bildirim sunucusu çalışıyor ✅\nFirebase bağlantısı: tamam\nSon zamanlayıcı: ' + (st?.last ? when(st.last) : 'henüz çalışmadı')
          + '\nKayıtlı cihaz sayısı: ' + toks.length + (toks.length ? ' (' + [...new Set(toks.map(t => String(t.data.email || '').replace(/(.{3}).*@/, '$1…@')))].join(', ') + ')' : '')
          + '\nSon değişiklik bildirimi: ' + (lp ? when(lp.at) + ' · ' + lp.jobs + ' bildirim, ' + lp.sent + ' gönderildi · hata: ' + lp.err : 'henüz yok'), { headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8' } }); }
      catch (e) { return new Response('Firebase bağlantısı HATALI ❌\n' + String(e.message || e).slice(0, 300), { status: 500, headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8' } }); }
    }
    return new Response('Noteberry push OK', { headers: cors });
  },
  async scheduled(evt, env, ctx) { ctx.waitUntil(reminders(env)); },
};
export { onPing, reminders };

