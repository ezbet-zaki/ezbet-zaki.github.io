/* مُرسل إشعارات ماتشات عزبة زكي — Cloudflare Worker، كرون كل دقيقة */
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

async function send(env, m, kind, prev) {
  const key = env.ONESIGNAL_REST_KEY;
  if (!key) return { skipped: 'no key' };
  const t1 = norm(m.home), t2 = norm(m.away);
  const filters = [];
  [t1, t2].forEach((t, i) => {
    if (i) filters.push({ operator: 'OR' });
    filters.push({ field: 'tag', key: teamTag(t), relation: '=', value: '1' });
  });
  let head = '', body = '';
  if (kind === 'start') {
    head = 'بداية الماتش ⚽';
    body = t1 + ' × ' + t2 + ' — الماتش بدأ دلوقتي';
  } else if (kind === 'goal') {
    head = 'جووول! ⚽';
    body = t1 + ' ' + (m.hs || '0') + ' - ' + (m.as || '0') + ' ' + t2;
  } else {
    head = 'نهاية الماتش';
    body = t1 + ' ' + (m.hs || '0') + ' - ' + (m.as || '0') + ' ' + t2;
  }
  const payload = {
    app_id: APP_ID,
    headings: { ar: head, en: head },
    contents: { ar: body, en: body },
    chrome_web_icon: ICON,
    big_picture: m.homeLogo || ICON,
    url: m.link,
    filters,
    ttl: 3600,
    android_channel_id: '',
    ios_attachments: {}
  };
  delete payload.android_channel_id;
  delete payload.ios_attachments;
  const r = await fetch('https://api.onesignal.com/notifications?c=web', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
    body: JSON.stringify(payload)
  });
  const txt = await r.text();
  return { status: r.status, body: txt.slice(0, 200) };
}

async function tick(env) {
  const all = (await espnMatches()).concat(await filgoalMatches());
  const sent = [];
  for (const m of all) {
    if (!m.home || !m.away) continue;
    const k = 'm:' + m.id;
    const prev = await env.EZ_STATE.get(k, 'json');
    const changed = !prev || prev.state !== m.state || prev.hs !== m.hs || prev.as !== m.as;
    if (!changed) continue;
    if (prev) {
      if (m.state === 'in' && prev.state !== 'in') sent.push({ m: m.id, kind: 'start', res: await send(env, m, 'start', prev) });
      else if (m.state === 'in' && (m.hs !== prev.hs || m.as !== prev.as)) sent.push({ m: m.id, kind: 'goal', res: await send(env, m, 'goal', prev) });
      else if (m.state === 'post' && prev.state !== 'post') sent.push({ m: m.id, kind: 'end', res: await send(env, m, 'end', prev) });
    }
    await env.EZ_STATE.put(k, JSON.stringify({ state: m.state, hs: m.hs, as: m.as, kickoff: m.kickoff }), { expirationTtl: 172800 });
  }
  return { matches: all.length, sent };
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(tick(env));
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
    if (u.pathname === '/player') {
      const key = env.ONESIGNAL_REST_KEY;
      if (!key) return new Response('no key', { status: 500 });
      const r = await fetch('https://api.onesignal.com/players?app_id=' + APP_ID + '&limit=5', { headers: { authorization: 'Key ' + key } });
      const j = await r.json().catch(function () { return null; });
      const list = ((j && j.players) || []).map(function (x) {
        return { id: x.id, type: x.device_type, last_active: x.last_active, notif_types: (x.notification_types === undefined ? 'absent' : x.notification_types), invalid: x.invalid_identifier, test: x.test_type, language: x.language, version: x.version, device_model: x.device_model, device_os: x.device_os, id_tail: String(x.identifier || '').slice(-12), raw_keys: Object.keys(x).slice(0, 40) };
      });
      return new Response(JSON.stringify({ total: (j && j.total_count) || 0, list: list }), { headers: { 'content-type': 'application/json' } });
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
    if (u.pathname === '/run') {
      const r = await tick(env);
      return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } });
    }
    return new Response('ezbet-zaki push worker ok', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};
