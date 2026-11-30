// In-memory stand-in for firebase-lb.js, used only by the tests (fake user, no network).
const user = { uid: 'u1', displayName: 'Tester', email: 't@example.com', emailVerified: true };
const noop = (k) => (String(k).startsWith('listen') ? (() => () => {}) : (async () => null));
const P = (o) => new Proxy(o, { get: (t, k) => (k in t ? t[k] : noop(k)) });
const db = window.__studyDb = JSON.parse(localStorage.getItem('__seedStudies') || '{"studies":{},"subs":{}}');
const listeners = [];
const subKey = (id, sub) => id + '/' + sub;
const fire = () => listeners.forEach(l => { if (!l.dead) l.run(); });
const list = (id, sub) => Object.entries(db.subs[subKey(id, sub)] || {}).map(([k, v]) => ({ id: k, ...v }));
const put = (id, sub, docId, data) => { (db.subs[subKey(id, sub)] = db.subs[subKey(id, sub)] || {})[docId] = data; fire(); return docId; };
let n = 0; const nid = () => 'd' + (++n) + Date.now().toString(36);
const listenSub = (sub) => (id, cb) => { const l = { run: () => cb(list(id, sub)) }; listeners.push(l); setTimeout(l.run, 0); return () => { l.dead = true; }; };
window.__calls = [];
window.Studies = P({
  create: async (uid, dn, o) => { const id = nid(); db.studies[id] = { name: o.name, creatorUid: uid, collaboratorUids: [uid], isActive: true, createdAt: { seconds: 1 }, ...(o.isHome ? { isHome: true } : {}) }; window.__calls.push('create'); return { id, ...db.studies[id] }; },
  get: async (id) => db.studies[id] ? { id, ...db.studies[id] } : null,
  getMine: async (uid) => Object.entries(db.studies).filter(([, s]) => s.collaboratorUids.includes(uid)).map(([id, s]) => ({ id, ...s })),
  markHome: async (id) => { db.studies[id].isHome = true; window.__calls.push('markHome:' + id); return true; },
  mergeInto: async (src, dst) => { let c = 0; for (const sub of ['entries','savedVerses','structures','trails','wordLog','notes']) for (const d of list(src, sub)) { const id = sub === 'wordLog' ? d.id : src + '_' + d.id; if (sub === 'wordLog' && (db.subs[subKey(dst, sub)] || {})[id]) continue; const { id: _x, ...data } = d; put(dst, sub, id, { ...data, mergedFromStudyId: src }); c++; } (db.studies[dst].mergedStudyIds = db.studies[dst].mergedStudyIds || []).push(src); window.__calls.push('merge:' + src + '>' + dst + ':' + c); return c; },
  openSession: async () => ({}), saveRhemaPos: async () => true,
  listenStudy: (id, cb) => { setTimeout(() => cb(db.studies[id] ? { id, ...db.studies[id] } : null), 0); return () => {}; },
  listenEntries: listenSub('entries'), listenVerses: listenSub('savedVerses'), listenStructures: listenSub('structures'),
  listenTrails: listenSub('trails'), listenWordLog: listenSub('wordLog'), listenNotes: listenSub('notes'),
  addEntry: async (id, uid, dn, e) => put(id, 'entries', nid(), { ...e, authorUid: uid, authorName: dn }),
  deleteEntry: async (id, eid) => { delete db.subs[subKey(id, 'entries')][eid]; fire(); return true; },
  saveVerse: async (id, uid, dn, v) => put(id, 'savedVerses', nid(), { ...v, savedByUid: uid }),
  saveStructure: async (id, uid, dn, data, sid) => put(id, 'structures', sid || nid(), { ...data, savedByUid: uid }),
  deleteStructure: async (id, sid) => { delete db.subs[subKey(id, 'structures')][sid]; fire(); return true; },
  saveTrail: async (id, uid, dn, t) => (put(id, 'trails', nid(), { ...t, savedByUid: uid }), true),
  deleteTrail: async (id, tid) => { delete db.subs[subKey(id, 'trails')][tid]; fire(); return true; },
  logWord: async (id, uid, dn, w) => put(id, 'wordLog', (w.layer === 'hebrew' ? 'H' : '') + String(w.strongs), { ...w, loggedByUid: uid }),
  deleteWordLog: async (id, wid) => { delete db.subs[subKey(id, 'wordLog')][wid]; fire(); return true; },
  getMemberNames: async () => ({}),
});
const marks = {};
window.Auth = P({
  getCurrentUser: () => user, onAuthChange: (cb) => setTimeout(() => cb(user), 50), whenAuthReady: async () => user,
  loadUserData: async () => ({ username: 'tester', displayName: 'Tester' }), listenUserDoc: () => () => {},
  listenRhemaMarks: (uid, cb) => { setTimeout(() => cb({}), 0); return () => {}; },
  saveRhemaMark: async (uid, ref, scope, m) => { marks[scope + '|' + ref] = m; window.__marks = marks; },
  deleteRhemaMark: async () => {}, listenRhemaTrails: () => () => {},
  checkUsernameTaken: async () => false, checkDisplayNameTaken: async () => false, syncUserData: async () => {},
  getAuthEmailInfo: () => ({}),
});
for (const k of ['Friends','Habits','CommunityPosts','Mercies','FCM','HabitReminders','LB','BibleQuizAI','BibleSearchAI','Events']) window[k] = P({});
window.Friends = P({ listen: () => () => {}, userMissing: async () => false });
