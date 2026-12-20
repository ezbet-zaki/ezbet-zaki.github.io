/* مُرسل إشعارات ماتشات عزبة زكي — Cloudflare Worker، كرون كل دقيقة */
const VER = 'v4-morning';
const APP_ID = '71d3ffb3-872b-4015-8c1c-57fdbc1796ca';
const SITE = 'https://ezbet-zaki.github.io';
const ICON = SITE + '/icon-512.png';

function norm(s) { return String(s || '').replace(/[\u0640\u064b-\u0652]/g, '').replace(/\s+/g, ' ').trim(); }
function teamTag(name) {
  const s = norm(name).toLowerCase();
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 'team_' + h.toString(36);
}
function cairoDate(d) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
  const g = t => (p.find(x => x.type === t) || {}).value;
  return g('year') + '-' + g('month') + '-' + g('day');
}
async function jget(url) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'ezbet-zaki-push/1.0' } });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) { return null; }
}
const CAF = ['caf.champions', 'caf.confed'];

async function espnMatches() {
  const days = [];
  const now = Date.now();
  for (let i = 0; i < 2; i++) {
    const d = new Date(now - i * 86400000);
    days.push(d.toISOString().slice(0, 10).replace(/-/g, ''));
  }
  const out = [];
  for (const d of days) {
    for (const sl of CAF) {
      const j = await jget(`https://site.api.espn.com/apis/site/v2/sports/soccer/${sl}/scoreboard?dates=${d}`);
      for (const ev of ((j && j.events) || [])) {
        const c = (ev.competitions || [])[0] || {};
        const comp = (c.competitors || []);
        const home = comp.find(x => x.homeAway === 'home') || comp[0] || {};
        const away = comp.find(x => x.homeAway === 'away') || comp[1] || {};
        const st = ((c.status || ev.status || {}).type || {});
        out.push({
          id: 'espn-' + ev.id,
          home: (home.team || {}).displayName || '',
          away: (away.team || {}).displayName || '',
          homeLogo: (home.team || {}).logo || '',
          hs: home.score == null ? '' : String(home.score),
          as: away.score == null ? '' : String(away.score),
          kickoff: ev.date || c.date || '',
          state: st.state === 'in' ? 'in' : (st.state === 'post' ? 'post' : 'pre'),
          clock: (c.status || {}).displayClock || '',
          link: SITE + '/match.html?id=' + encodeURIComponent(ev.id) + '&l=' + sl,
          comp: 'كأس أفريقيا'
        });
      }
    }
  }
  return out;
}

async function filgoalMatches() {
  const out = [];
  const now = Date.now();
  for (let i = 0; i < 2; i++) {
    const day = cairoDate(new Date(now - i * 86400000));
    const j = await jget('https://www.filgoal.com/matches/AjaxList?date=' + day);
    const list = Array.isArray(j) ? j : ((j && j.matches) || []);
    for (const m of list) {
      const id = m.Id || m.id;
      if (!id) continue;
      const st = String(m.CurrentMatchStatus && m.CurrentMatchStatus.Name || m.CurrentMatchStatus || '');
      const live = /Live|مباشر|شوط|جاري/i.test(st) || (m.CurrentMatchStatus && m.CurrentMatchStatus.TimeElapsed);
      const done = /Ended|انتهت|Finished|FT/i.test(st);
      out.push({
        id: 'fg-' + id,
        home: norm(m.HomeTeamName), away: norm(m.AwayTeamName),
        homeLogo: m.HomeTeamLogo || '', as_logo: m.AwayTeamLogo || '',
        hs: m.HomeScore == null ? '' : String(m.HomeScore),
        as: m.AwayScore == null ? '' : String(m.AwayScore),
        kickoff: m.Date || '',
        state: done ? 'post' : (live ? 'in' : 'pre'),
        clock: (m.CurrentMatchStatus && m.CurrentMatchStatus.TimeElapsed) || '',
        link: SITE + '/match.html?fg=fg-' + id,
        comp: m.ChampionshipName || 'ماتش كورة'
      });
    }
  }
  return out;
}

async function send(env, m, kind) {
  const key = env.ONESIGNAL_REST_KEY;
  if (!key) return 'no key';
  if (kind === 'news') {
    const body = { app_id: APP_ID, headings: { ar: 'عزبة زكي', en: 'Ezbet Zaki' },
      contents: { ar: m.body || '', en: m.body || '' }, chrome_web_icon: ICON, url: m.link || SITE, ttl: 86400 };
    const r = await fetch('https://api.onesignal.com/notifications?c=web', {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
      body: JSON.stringify(Object.assign({}, body, { included_segments: ['Total Users'] })) });
    return 'news:' + r.status + ' ' + (await r.text()).slice(0, 120);
  }
  const t1 = norm(m.home), t2 = norm(m.away);
  const filters = [];
  [t1, t2].forEach(function (t, i) {
    if (i) filters.push({ operator: 'OR' });
    filters.push({ field: 'tag', key: teamTag(t), relation: '=', value: '1' });
  });
  let head = '', body = '';
  if (kind === 'start') { head = 'بداية الماتش'; body = t1 + ' × ' + t2 + ' — الماتش بدأ دلوقتي'; }
  else if (kind === 'ht') { head = 'نهاية الشوط الأول'; body = t1 + ' ' + (m.hs || '0') + ' - ' + (m.as || '0') + ' ' + t2 + ' — الشوط الأول خلص'; }
  else if (kind === 'goal') { head = 'جووول!'; body = t1 + ' ' + (m.hs || '0') + ' - ' + (m.as || '0') + ' ' + t2; }
  else { head = 'نهاية الماتش'; body = t1 + ' ' + (m.hs || '0') + ' - ' + (m.as || '0') + ' ' + t2; }
  const base = {
    app_id: APP_ID,
    headings: { ar: head, en: head },
    contents: { ar: body, en: body },
    chrome_web_icon: ICON,
    big_picture: m.homeLogo || ICON,
    url: m.link,
    ttl: 3600
  };
  async function post(body2) {
    const r = await fetch('https://api.onesignal.com/notifications?c=web', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
      body: JSON.stringify(body2)
    });
    const t = await r.text();
    return { status: r.status, text: t };
  }
  const withFilter = Object.assign({}, base, { filters: filters });
  const res = await post(withFilter);
  if (res.status >= 400 || /not subscribed/i.test(res.text) || /\"id\":\"\"/.test(res.text)) {
    const all = Object.assign({}, base, { included_segments: ['Total Users'] });
    const res2 = await post(all);
    return 'tag:' + res.status + ' all:' + res2.status + ' ' + res2.text.slice(0, 120);
  }
  return res.status + ' ' + res.text.slice(0, 120);
}

function mergeArabic(espn, caf) {
  const used = {};
  const list = espn.slice().sort(function (a, b) { return new Date(a.kickoff) - new Date(b.kickoff); });
  list.forEach(function (m) {
    const t = new Date(m.kickoff).getTime();
    if (!isFinite(t)) return;
    let best = null, bestD = 25 * 60000;
    caf.forEach(function (c, i) {
      if (used[i]) return;
      const tc = new Date(c.date).getTime();
      if (!isFinite(tc)) return;
      const d = Math.abs(tc - t);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best != null) {
      used[best] = 1;
      m.home = caf[best].home; m.away = caf[best].away;
      m.homeLogo = caf[best].homeLogo || m.homeLogo;
    }
  });
}

async function cafMap() {
  const j = await jget('https://ezbet-zaki.github.io/caf.json?t=' + Date.now());
  return ((j && j.matches) || []).map(function (m) { return { home: m.home, away: m.away, date: m.date, homeLogo: m.homeLogo || '', awayLogo: m.awayLogo || '' }; });
}

async function tick(env) {
  const espn = await espnMatches();
  const caf = await cafMap();
  mergeArabic(espn, caf);
  const raw = espn.concat(await filgoalMatches());
  /* منع تكرار نفس الماتش: مرة واحدة بس لو جه من ESPN وفيل جول (أو من أكتر من مسابقة) */
  const seenId = new Set();
  const all = [];
  for (const m of raw) {
    if (m.id && seenId.has(m.id)) continue;
    if (m.id) seenId.add(m.id);
    const t = new Date(m.kickoff).getTime();
    let dup = false;
    for (const x of all) {
      const tx = new Date(x.kickoff).getTime();
      if (isFinite(t) && isFinite(tx) && Math.abs(tx - t) < 25 * 60000 && x.home === m.home && x.away === m.away) { dup = true; break; }
    }
    if (dup) continue;
    all.push(m);
  }
  const sent = [];
  for (const m of all) {
    if (!m.home || !m.away) continue;
    const k = 'm:' + m.id;
    const prev = await env.EZ_STATE.get(k, 'json');
    const min = parseInt(String(m.clock || '').replace(/[^0-9]/g, ''), 10);
    const changed = !prev || prev.state !== m.state || prev.hs !== m.hs || prev.as !== m.as || prev.ht !== (min >= 45 ? 1 : 0);
    if (!changed) continue;
    if (prev) {
      if (m.state === 'in' && prev.state !== 'in') sent.push({ m: m.id, kind: 'start', res: await send(env, m, 'start', prev) });
      else if (m.state === 'in' && min >= 45 && !prev.ht) sent.push({ m: m.id, kind: 'ht', res: await send(env, m, 'ht', prev) });
      else if (m.state === 'in' && m.hs !== '' && m.as !== '' && prev.hs !== '' && prev.as !== '' && (m.hs !== prev.hs || m.as !== prev.as)) sent.push({ m: m.id, kind: 'goal', res: await send(env, m, 'goal', prev) });
      else if (m.state === 'post' && prev.state !== 'post') sent.push({ m: m.id, kind: 'end', res: await send(env, m, 'end', prev) });
    }
    await env.EZ_STATE.put(k, JSON.stringify({ state: m.state, hs: m.hs, as: m.as, kickoff: m.kickoff, ht: min >= 45 ? 1 : 0 }), { expirationTtl: 172800 });
  }
  const newsSent = await newsTick(env);
  return { matches: all.length, sent, newsSent };
}

/* أخبار الرياضة الجديدة من news.json — إشعار مرة واحدة لكل خبر */
/* إشعار الصبح: ماتشات النهاردة للفرق اللي المستخدم بیتابعها (OneSignal tags) */
function cairoNow() {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  const [h, m] = p.split(':').map(Number);
  return { h, m };
}
function timeArCairo(iso) {
  try {
    return new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit' })
      .format(new Date(iso)).replace(/\u200f/g, '');
  } catch (e) { return ''; }
}
async function morningDigest(env, force) {
  const now = cairoNow();
  const today = cairoDate(new Date());
  const key = 'morning:' + today;
  if (!force) {
    if (now.h !== 9) return { skipped: 'not 9am' };
    if (await env.EZ_STATE.get(key)) return { skipped: 'already sent today' };
  }
  const j = await jget(SITE + '/caf.json?t=' + Date.now());
  const list = ((j && j.matches) || []).filter(function (m) {
    return String(m.date || '').slice(0, 10) === today && m.status !== 'post' && m.home && m.away;
  });
  const out = [];
  for (const m of list) {
    const head = 'ماتش النهاردة';
    const body = m.home + ' × ' + m.away + ' — ' + timeArCairo(m.date) + (m.venue ? ' · ' + m.venue : '') +
      '. لمزيد من التفاصيل اضغط على الإشعار';
    const res = await sendMorning(env, m, head, body);
    out.push({ m: m.id, res });
  }
  await env.EZ_STATE.put(key, JSON.stringify({ at: Date.now(), n: out.length }), { expirationTtl: 172800 });
  return { matches: list.length, sent: out };
}
async function sendMorning(env, m, head, body) {
  const key = env.ONESIGNAL_REST_KEY;
  if (!key) return 'no key';
  const filters = [];
  [m.home, m.away].forEach(function (t, i) {
    if (i) filters.push({ operator: 'OR' });
    filters.push({ field: 'tag', key: teamTag(t), relation: '=', value: '1' });
  });
  const payload = {
    app_id: APP_ID,
    headings: { ar: head, en: 'Match today' },
    contents: { ar: body, en: body },
    chrome_web_icon: ICON,
    big_picture: m.homeLogo || ICON,
    url: SITE + '/match.html?fg=' + encodeURIComponent(m.id),
    ttl: 21600,
    collapse_id: 'morning-' + cairoDate(new Date())
  };
  const r = await fetch('https://api.onesignal.com/notifications?c=web', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
    body: JSON.stringify(Object.assign({}, payload, { filters: filters }))
  });
  return r.status + ' ' + (await r.text()).slice(0, 100);
}

async function newsTick(env) {
  const j = await jget(SITE + '/news.json?t=' + Date.now());
  const stories = (j && j.stories) || [];
  const out = [];
  for (const n of stories.slice(0, 15)) {
    const id = String(n.id || '');
    if (!id) continue;
    const k = 'n:' + id;
    if (await env.EZ_STATE.get(k)) continue;
    await env.EZ_STATE.put(k, '1', { expirationTtl: 60 * 86400 });
    if (n.section !== 'sports' && n.section !== 'main') continue;
    const when = Date.parse(n.published || '');
    if (isFinite(when) && (Date.now() - when) > 8 * 3600 * 1000) continue;
    out.push({ id, res: await send(env, { body: n.title || '', link: SITE + '/news-' + id + '.html' }, 'news') });
    if (out.length >= 2) break;
  }
  return out;
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async function () {
      await tick(env);
      const n = cairoNow();
      if (n.h === 9 && n.m < 15) await morningDigest(env, false);
    })());
  },
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/notif') {
      const key = env.ONESIGNAL_REST_KEY;
      if (!key) return new Response('no key', { status: 500 });
      const id = u.searchParams.get('id') || '';
      const r = await fetch('https://api.onesignal.com/notifications/' + encodeURIComponent(id) + '?app_id=' + APP_ID, { headers: { authorization: 'Key ' + key } });
      return new Response(await r.text(), { headers: { 'content-type': 'application/json' } });
    }
    if (u.pathname === '/recent') {
      const key = env.ONESIGNAL_REST_KEY;
      if (!key) return new Response('no key', { status: 500 });
      const r = await fetch('https://api.onesignal.com/notifications?app_id=' + APP_ID + '&limit=6', { headers: { authorization: 'Key ' + key } });
      const j = await r.json().catch(function () { return null; });
      const list = ((j && j.notifications) || []).map(function (n) {
        return { id: n.id, head: (n.headings && n.headings.ar) || '', body: (n.contents && n.contents.ar) || '', at: n.queued_at, ok: n.successful, fail: n.failed };
      });
      return new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json' } });
    }
    if (u.pathname === '/check') {
      const key = env.ONESIGNAL_REST_KEY;
      if (!key) return new Response('no key', { status: 500 });
      const r = await fetch('https://api.onesignal.com/apps/' + APP_ID, { headers: { authorization: 'Key ' + key } });
      return new Response('get ' + r.status + ' ' + (await r.text()).slice(0, 300));
    }
    if (u.pathname === '/setup') {
      const key = env.ONESIGNAL_REST_KEY;
      if (!key) return new Response('no key', { status: 500 });
      const r = await fetch('https://api.onesignal.com/apps/' + APP_ID, {
        method: 'PUT',
        headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
        body: JSON.stringify({
          chrome_web_icon: ICON,
          chrome_web_badge: ICON,
          chrome_web_default_notification_icon: ICON,
          welcome_notification: { enabled: true, message: { ar: 'تم تفعيل الإشعارات — هنبلّغك بماتشات الفرق اللي بتتابعها ⚽', en: 'Notifications on' }, title: { ar: 'عزبة زكي', en: 'Ezbet Zaki' }, url: SITE + '/follow.html' }
        })
      });
      return new Response('setup ' + r.status + ' ' + (await r.text()).slice(0, 300));
    }
    if (u.pathname === '/morning') {
      const r = await morningDigest(env, true);
      return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } });
    }
    if (u.pathname === '/ver') return new Response(VER + ' ' + new Date().toISOString());
    if (u.pathname === '/run') {
      const r = await tick(env);
      return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } });
    }
    return new Response('ezbet-zaki push worker ok', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};
