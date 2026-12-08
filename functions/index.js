// Notova bildirim sunucusu: ortak alandaki değişikliklerde ve görev zamanı gelince
// ilgili kişilerin telefonuna anlık bildirim (FCM web push) gönderir.
const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { setGlobalOptions } = require('firebase-functions/v2');
const admin = require('firebase-admin');

admin.initializeApp();
setGlobalOptions({ region: 'europe-west1', maxInstances: 3 });
const db = admin.firestore();

const clean = t => String(t || '').replace(/@\S+/g, '').trim();
const when = t => new Date(t).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// e-posta ya da uid listesine bildirim gönder
async function push(targets, msg) {
  const emails = [...new Set(targets.emails || [])].filter(Boolean);
  const uids = [...new Set(targets.uids || [])].filter(Boolean);
  if (!emails.length && !uids.length) return;
  const docs = [];
  for (let i = 0; i < emails.length; i += 10) docs.push(...(await db.collection('pushTokens').where('email', 'in', emails.slice(i, i + 10)).get()).docs);
  for (let i = 0; i < uids.length; i += 10) docs.push(...(await db.collection('pushTokens').where('uid', 'in', uids.slice(i, i + 10)).get()).docs);
  const tokens = [...new Set(docs.map(d => d.id))];
  if (!tokens.length) return;
  const res = await admin.messaging().sendEachForMulticast({
    tokens,
    data: { title: msg.title, body: msg.body || '', tag: msg.tag || '', url: msg.url || './' },
    webpush: { headers: { Urgency: 'high', TTL: '86400' } },
  });
  // geçersiz cihaz anahtarlarını temizle
  await Promise.all(res.responses.map((r, i) => (!r.success && /registration-token-not-registered|invalid-registration-token|invalid-argument/.test(r.error?.code || '')) ? db.doc('pushTokens/' + tokens[i]).delete().catch(() => {}) : null));
}

exports.onSharedNote = onDocumentWritten('spaces/{sid}/notes/{nid}', async ev => {
  const before = ev.data.before.exists ? ev.data.before.data() : null;
  const after = ev.data.after.exists ? ev.data.after.data() : null;
  if (!after || after.deletedAt) return;
  const sp = (await db.doc('spaces/' + ev.params.sid).get()).data();
  if (!sp) return;
  const actor = after.updatedBy || {}, who = actor.name || 'Biri', spn = sp.name || 'Ortak alan';
  const others = (sp.members || []).filter(e => e !== actor.email);
  const url = './?note=' + ev.params.nid;
  const jobs = [];
  if (!before) {
    jobs.push(push({ emails: others }, { title: `${spn}: ${who} not ekledi`, body: after.title || '', tag: 'n-' + ev.params.nid, url }));
  } else {
    (after.blocks || []).forEach((b, bi) => {
      if (b.type !== 'check') return;
      const ob = (before.blocks || [])[bi] || {};
      (b.items || []).forEach(it => {
        const oi = (ob.items || []).find(x => x.t === it.t);
        if (it.asBy && it.asBy !== actor.email && it.d && oi && !oi.d)
          jobs.push(push({ emails: [it.asBy] }, { title: `✅ ${it.dBy || who} görevi tamamladı`, body: `${clean(it.t)} · ${spn}`, tag: 'done-' + ev.params.nid + it.t, url }));
        if (it.as && it.as !== actor.email && !it.d && (!oi || oi.as !== it.as))
          jobs.push(push({ emails: [it.as] }, { title: `📌 ${who} sana görev atadı`, body: `${clean(it.t)} · ${spn}`, tag: 'as-' + ev.params.nid + it.t, url }));
      });
    });
    if (after.ok && !before.ok && after.createdBy?.email && after.createdBy.email !== actor.email)
      jobs.push(push({ emails: [after.createdBy.email] }, { title: `✅ ${after.okBy || who} tamamladı`, body: `${after.title || 'Görev'} · ${spn}`, tag: 'ok-' + ev.params.nid, url }));
    if (after.due && after.due !== before.due)
      jobs.push(push({ emails: others }, { title: `📅 ${who} takvime ekledi`, body: `${after.title || 'Görev'} · ${when(after.due)} · ${spn}`, tag: 'due-' + ev.params.nid, url }));
  }
  await Promise.all(jobs);
});

const step = (t, r) => { const d = new Date(t); if (r === 'd') d.setDate(d.getDate() + 1); else if (r === 'w') d.setDate(d.getDate() + 7); else if (r === 'm') d.setMonth(d.getMonth() + 1); return d.getTime(); };

// Her 5 dakikada: zamanı gelen kişisel hatırlatıcılar ve ortak görevler
exports.reminders = onSchedule({ schedule: 'every 5 minutes', timeZone: 'Europe/Istanbul' }, async () => {
  const now = Date.now(), from = now - 5 * 60 * 1000;
  const due = (at, rep) => { let t = at; let i = 0; if (rep) while (step(t, rep) <= now && i++ < 2000) t = step(t, rep); return t > from && t <= now; };
  const jobs = [];
  const metas = await db.collectionGroup('meta').get();
  for (const m of metas.docs) {
    const uid = m.ref.parent.parent?.id; const rem = m.data().rem || {};
    for (const id in rem) {
      const r = rem[id]; if (!r || !r.at || (!r.rep && r.ok)) continue;
      if (!due(r.at, r.rep)) continue;
      const n = (await db.doc(`users/${uid}/notes/${id}`).get()).data();
      if (!n || n.deletedAt || n.gone) continue;
      jobs.push(push({ uids: [uid] }, { title: '⏰ ' + (n.title || 'Hatırlatıcı'), body: 'Zamanı geldi', tag: 'rem-' + id, url: './?note=' + id }));
    }
  }
  const spaces = await db.collection('spaces').get();
  for (const s of spaces.docs) {
    const notes = await s.ref.collection('notes').where('due', '>', 0).get();
    for (const n of notes.docs) {
      const d = n.data(); if (d.deletedAt || (!d.dueRep && d.ok) || !due(d.due, d.dueRep)) continue;
      jobs.push(push({ emails: s.data().members || [] }, { title: '⏰ ' + (s.data().name || 'Ortak alan') + ': ' + (d.title || 'Görev'), body: 'Zamanı geldi', tag: 'due-' + n.id, url: './?note=' + n.id }));
    }
  }
  await Promise.all(jobs);
});
