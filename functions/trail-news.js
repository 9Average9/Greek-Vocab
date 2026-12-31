// What's worth telling someone about their friends' Bible reading, worked out
// once a day (index.js sends it). Pure: no database, so tests can live through
// months of it. Three kinds only, so it stays special:
//   done   a friend finished a plan
//   side   the two of you have stayed close together for 30, then 100 days
//   caught a friend who was well behind you closed the gap
// It never says who is behind.
const AWAY = 14;                                 // a plan left alone this long isn't being read
const dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

// The plan someone is reading: for you the one your trail shows, for a friend
// the longest, like js/trail-friends.js _tfMain.
function reading(plans, today, mine) {
  const open = plans.filter(p => !p.done && dayDiff(p.at, today) <= AWAY);
  return (mine && open.find(p => p.cur)) || open.sort((a, b) => b.size - a.size || (a.at < b.at ? 1 : -1))[0] || null;
}

// me: your own plans; friends: [{ uid, plans }]; state: what this returned
// yesterday, by friend. Returns the news and the state to keep.
function trailNews({ today, me = [], friends = [], state = {} }) {
  const news = [], keep = {}, a = reading(me, today, true);
  for (const f of friends) {
    const was = state[f.uid] || {}, now = keep[f.uid] = {};
    if (was.caught && dayDiff(was.caught, today) < 30) now.caught = was.caught;

    const done = f.plans.filter(p => p.done), told = was.told || [];
    const fresh = done.filter(p => !told.includes(p.id) && dayDiff(p.at, today) <= 3 && (p.n || p.size) >= 3).sort((x, y) => y.size - x.size)[0];
    if (done.length) now.told = done.map(p => p.id);
    if (fresh) news.push({ kind: "done", uid: f.uid, plan: fresh.name || "" });

    const b = reading(f.plans, today);
    if (!a || !b) continue;
    now.k = `${a.id}|${b.id}`;
    const same = was.k === now.k, gap = a.f - b.f, n = b.n || Math.max(1, b.size / 3.5);

    // Caught up: at least 5% and three readings behind, then level.
    let back = same && was.back === true;
    if (gap >= .05 && gap * n >= 3) back = true;
    else if (back && gap <= Math.max(.01, .5 / n)) {
      back = false;
      if (gap >= -Math.max(.03, 1.5 / n) && Math.min(a.f, b.f) >= .1 && !now.caught) {
        const x = Math.floor(a.f * 100 + 1e-6), y = Math.floor(b.f * 100 + 1e-6);
        news.push({ kind: "caught", uid: f.uid, at: x === y ? `${x}%` : `about ${Math.round((a.f + b.f) * 50)}%` });
        now.caught = today;
      }
    }
    if (back) now.back = true;

    // Side by side: within 5%, both reading every week. A little drift is fine.
    const active = dayDiff(a.at, today) <= 7 && dayDiff(b.at, today) <= 7;
    let since = same ? was.since : null, said = since ? was.said || 0 : 0;
    if (since && !(active && Math.abs(gap) <= .08)) { since = null; said = 0; }
    if (!since && active && Math.abs(gap) <= .05) since = today;
    if (since) {
      const days = dayDiff(since, today), mark = days >= 100 ? 100 : days >= 30 ? 30 : 0;
      if (mark > said) { said = mark; news.push({ kind: "side", uid: f.uid, days: mark }); }
      now.since = since;
      if (said) now.said = said;
    }
  }
  return { news, state: keep };
}

const people = l => l.length === 1 ? l[0] : l.length === 2 ? `${l[0]} and ${l[1]}` : `${l[0]} and ${l.length - 1} others`;

// One notification for all of a day's news. Each item has the friend's `name`.
// `text` is the whole of it (the inbox); title and body are the push.
function trailNewsCopy(news) {
  const first = x => String(x.name || "").trim().split(/\s+/)[0] || "A friend", of = (kind, days) => news.filter(x => x.kind === kind && (!days || x.days === days));
  const done = of("done"), caught = of("caught"), lines = [];
  if (done.length) lines.push(done.length === 1 ? `${first(done[0])} made it to the top! They finished ${done[0].plan || "their Bible reading plan"}. 🎉` : `${people(done.map(first))} made it to the top! They finished their Bible reading plans. 🎉`);
  for (const d of [100, 30]) if (of("side", d).length) lines.push(`${d} days side by side! You and ${people(of("side", d).map(first))} have been reading the Bible together all this time. 👣`);
  if (caught.length) lines.push(`Look who’s here! ${people(caught.map(first))} caught up to you in your Bible reading. ${caught.length === 1 ? `You’re both ${caught[0].at} through. ` : ""}🙌`);
  const lead = done[0] || of("side", 100)[0] || of("side", 30)[0] || caught[0], text = lines.join(" ");
  let title = "Friends on your trail", body = text;
  if (news.length === 1) {                       // like the other pushes: who, then what
    title = String(lead.name || "A friend").trim();
    body = lead.kind === "done" ? `Made it to the top! They finished ${lead.plan || "their Bible reading plan"} 🎉`
      : lead.kind === "side" ? `You two have read the Bible side by side for ${lead.days} days! 👣`
      : `Caught up to you in your Bible reading! You’re both ${lead.at} through 🙌`;
  }
  return { title, body, text, lead };
}

module.exports = { trailNews, trailNewsCopy };
