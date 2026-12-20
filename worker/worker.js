/* مُرسل إشعارات ماتشات عزبة زكي — Cloudflare Worker، كرون كل دقيقة */
const VER = 'v6-live';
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


async function filgoalDay(offsetDays) {
  const out = [];
  const day = cairoDate(new Date(Date.now() + offsetDays * 86400000));
  const j = await jget('https://www.filgoal.com/matches/AjaxList?date=' + day);
  const list = Array.isArray(j) ? j : ((j && j.matches) || []);
  for (const m of list) {
    const id = m.Id || m.id;
    if (!id) continue;
    const st = String((m.CurrentMatchStatus && m.CurrentMatchStatus.Name) || m.CurrentMatchStatus || '');
    const live = /Live|مباشر|شوط|جاري/i.test(st) || !!(m.CurrentMatchStatus && m.CurrentMatchStatus.TimeElapsed);
    const done = /Ended|انتهت|Finished|FT/i.test(st);
    const minute = (m.CurrentMatchStatus && m.CurrentMatchStatus.TimeElapsed) || '';
    out.push({
      id: 'fg-' + id,
      home: norm(m.HomeTeamName), away: norm(m.AwayTeamName),
      homeLogo: m.HomeTeamLogo || '', awayLogo: m.AwayTeamLogo || '',
      hs: m.HomeScore == null ? '' : String(m.HomeScore),
      as: m.AwayScore == null ? '' : String(m.AwayScore),
      kickoff: m.Date || '',
      state: done ? 'post' : (live ? 'in' : 'pre'),
      minute: minute,
      statusName: st,
      comp: m.ChampionshipName || 'ماتش كورة',
      venue: m.StadiumName || '',
      link: SITE + '/match.html?fg=fg-' + id
    });
  }
  return out;
}

/* كل ماتشات فيل جول في يوم قبل ويوم الماتش ويوم بعده — عشان التذكير قبل الماتش بساعتين */
async function filgoalAllDays() {
  const days = await Promise.all([filgoalDay(-1), filgoalDay(0), filgoalDay(1)]);
  const seen = new Set();
  const out = [];
  for (const list of days) {
    for (const m of (list || [])) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      out.push(m);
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
  /* النتيجة بتتحط جنب اسم كل فريق — ممنوع سطر «2 - 1» مجمّع (بيتقري مقلوب في RTL) */
  const scoreLine = t1 + ' ' + (m.hs || '0') + ' — ' + t2 + ' ' + (m.as || '0');
  const minTxt = String(m.minute || '').replace(/[^0-9+]/g, '');
  let head = '', body = '';
  if (kind === 'remind') {
    head = 'بعد ساعتين';
    body = t1 + ' × ' + t2 + ' — ' + timeArCairo(m.kickoff) + (m.comp ? ' · ' + m.comp : '') + '. اضغط للتفاصيل';
  } else if (kind === 'start') {
    head = 'انطلاق المباراة';
    body = t1 + ' × ' + t2 + ' — الماتش بدأ دلوقتي' + (m.comp ? ' · ' + m.comp : '');
  } else if (kind === 'goal') {
    head = 'جووول!';
    var who = (m._scorer ? (' — ' + m._scorer) : '');
    body = t1 + ' ' + (m.hs || '0') + ' — ' + t2 + ' ' + (m.as || '0') + who +
      (minTxt ? (' (د ' + minTxt + ')') : '');
  } else if (kind === 'ht') {
    head = 'نهاية الشوط الأول';
    body = scoreLine + (m.comp ? ' · ' + m.comp : '');
  } else if (kind === 'h2') {
    head = 'بداية الشوط الثاني';
    body = scoreLine;
  } else if (kind === 'red') {
    head = 'بطاقة حمراء';
    body = (m._redPlayer || '') + (m._redTeam ? (' — ' + m._redTeam) : '') +
      (m._redMinute ? (' (د ' + m._redMinute + ')') : '') + ' · ' + scoreLine;
  } else {
    head = 'انتهت الماتش';
    body = scoreLine;
  }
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
  /* ممنوع أي fallback لكل المشتركين: الإشعارات لمتابعي الفريقين بس */
  const withFilter = Object.assign({}, base, { filters: filters });
  const res = await post(withFilter);
  return res.status + ' ' + res.text.slice(0, 120);
}




/* أحداث الماتش من صفحة فيل جول (هدف/كارت أحمر) — كاش دقيقة لكل ماتش */
async function fgEvents(id) {
  const key = 'ev:' + id;
  try {
    const raw = await EZ_STATE.get(key);
    if (raw) { const o = JSON.parse(raw); if (o && o.at && (Date.now() - o.at) < 60000) return o.list || []; }
  } catch (e) {}
  const mid = String(id || '').replace(/^fg-/, '');
  if (!mid) return [];
  let html = '';
  try {
    const r = await fetch('https://www.filgoal.com/matches/' + mid, { headers: { 'user-agent': 'ezbet-zaki-push/1.0' } });
    if (!r.ok) return [];
    html = await r.text();
  } catch (e) { return []; }
  const out = [], seen = new Set();
  const re = /\{[^{}]*"MatchEventTypeName"[^{}]*\}/g;
  let mm;
  while ((mm = re.exec(html))) {
    let e;
    try { e = JSON.parse(mm[0]); } catch (err) { continue; }
    if (seen.has(e.Id)) continue;
    seen.add(e.Id);
    const t = String(e.MatchEventTypeName || '');
    let kind = 'other';
    if (t === 'هدف' || t === 'هدف عكسي' || t === 'ضربة جزاء' || t === 'ركلة جزاء') kind = 'goal';
    else if (t === 'بطاقة حمراء') kind = 'red';
    else if (t === 'بطاقة صفراء') kind = 'yellow';
    else if (t === 'تبديل') kind = 'sub';
    else if (t === 'إصابة') kind = 'injury';
    out.push({ kind, type: t, player: e.PlayerAName || '', player2: e.PlayerBName || '',
      team: e.TeamName || '', minute: e.CalculatedTime || e.Time || '',
      extra: e.CalculatedAdditionalTime || 0, id: e.Id });
  }
  try { await EZ_STATE.put(key, JSON.stringify({ at: Date.now(), list: out }), { expirationTtl: 300 }); } catch (e) {}
  return out;
}

async function tick(env) {
  /* مصدر واحد للنتايج والأسماء: فيل جول (عربي، وبيتحدث كل دقيقة) —
     عشان كده مفيش تكرار من مصدرين ومفيش أسماء إنجليزي في الإشعارات. */
  const all = await filgoalAllDays();
  const now = Date.now();
  const sent = [];
  for (const m of all) {
    if (!m.home || !m.away) continue;
    const k = 'm:' + m.id;
    const prev = await env.EZ_STATE.get(k, 'json');
    const kick = Date.parse(m.kickoff);
    const cur = {
      state: m.state,
      hs: m.hs, as: m.as,
      kickoff: m.kickoff,
      reminded: prev ? !!prev.reminded : false,
      goalSent: (prev && prev.goalSent) || '',
      pending: '',
      half: (prev && prev.half) || '',
      redSent: (prev && prev.redSent) || []
    };

    /* ١) تذكير قبل الماتش بساعتين — مرة واحدة بس لكل ماتش */
    if (!cur.reminded && m.state === 'pre' && isFinite(kick) && now >= kick - 2 * 3600 * 1000 && now < kick) {
      cur.reminded = true;
      sent.push({ m: m.id, kind: 'remind', res: await send(env, m, 'remind') });
    }

    /* ٢) انطلاق المباراة */
    if (prev && prev.state !== 'in' && m.state === 'in') {
      sent.push({ m: m.id, kind: 'start', res: await send(env, m, 'start') });
    }

    /* ٣) الجول: لازم النتيجة تتغير من أرقام لأرقام، ونتأكد إنها ثبتت
       في الدورة اللي بعدها قبل ما نبعت — عشان مفيش «جووول» وهمي. */
    const scoreKey = (m.hs !== '' && m.as !== '') ? (m.hs + '-' + m.as) : '';
    const prevScore = prev ? (String(prev.hs) + '-' + String(prev.as)) : '';
    if (m.state === 'in' && scoreKey && prev && prev.pending === scoreKey) {
      /* النتيجة الجديدة ثبتت دورتين ورا بعض — دلوقتي بس بنبعت الجول */
      if (cur.goalSent !== scoreKey) {
        cur.goalSent = scoreKey;
        sent.push({ m: m.id, kind: 'goal', res: await send(env, m, 'goal') });
      }
      cur.pending = '';
    } else if (m.state === 'in' && scoreKey && prev && prev.state === 'in' && prevScore !== scoreKey) {
      /* تغيّر جديد: بنسجله ونستنى تأكيد الدورة الجاية (عشان مفيش جول وهمي) */
      cur.pending = scoreKey;
    } else if (prev && prev.pending && prev.pending !== scoreKey) {
      cur.pending = '';           /* النتيجة رجعت أو اتغيرت تاني — بنلغي */
    }

    /* ٣ب) نهاية الشوط الأول وبداية التاني */
    const stName = String(m.statusName || '');
    const wasHalf = (prev && prev.half) || '';
    if (m.state === 'in' && /بين الشوطين|نهاية الشوط/.test(stName) && wasHalf !== 'ht') {
      cur.half = 'ht';
      sent.push({ m: m.id, kind: 'ht', res: await send(env, m, 'ht') });
    } else if (m.state === 'in' && /الشوط الثاني/.test(stName) && wasHalf === 'ht') {
      cur.half = 'h2';
      sent.push({ m: m.id, kind: 'h2', res: await send(env, m, 'h2') });
    }

    /* ٣ج) اسم الهداف + الكروت الحمراء (من أحداث فيل جول، مرة واحدة لكل حدث) */
    if (m.state === 'in') {
      const evs = await fgEvents(m.id);
      const goals = evs.filter(function (e) { return e.kind === 'goal'; });
      if (goals.length) {
        const g = goals[goals.length - 1];
        m._scorer = g.player + (g.team ? (' (' + g.team + ')') : '');
        m._goalMinute = g.minute;
      }
      const reds = evs.filter(function (e) { return e.kind === 'red'; });
      const sentReds = (prev && prev.redSent) || [];
      for (const rd of reds) {
        const key2 = rd.player + '@' + rd.minute;
        if (sentReds.indexOf(key2) > -1) continue;
        sentReds.push(key2);
        m._redPlayer = rd.player; m._redTeam = rd.team; m._redMinute = rd.minute;
        sent.push({ m: m.id, kind: 'red', res: await send(env, m, 'red') });
      }
      cur.redSent = sentReds;
    }

    /* ٤) نتيجة الماتش */
    if (prev && prev.state !== 'post' && m.state === 'post') {
      sent.push({ m: m.id, kind: 'end', res: await send(env, m, 'end') });
    }

    await env.EZ_STATE.put(k, JSON.stringify(cur), { expirationTtl: 172800 });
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


/* ---------- /live : نتيجة لحظية للموقع (كاش ٣٥ ثانية عشان ما نضربش فيل جول) ---------- */
function fgMinute(m) {
  const st = m.CurrentMatchStatus || {};
  const nm = String(st.MatchStatusName || st.Name || '');
  let mins = (st.TimeElapsed && st.TimeElapsed.Minutes);
  if (typeof mins !== 'number') return '';
  if (nm.indexOf('الثاني') > -1) mins += 45;
  else if (nm.indexOf('إضافي') > -1 || nm.indexOf('اضافي') > -1) mins += 90;
  if (!isFinite(mins) || mins < 0 || mins > 130) return '';
  return String(mins);
}
async function liveFeed() {
  const key = 'live:' + cairoDate(new Date());
  let last = null;
  try {
    const raw = await EZ_STATE.get(key);
    if (raw) {
      last = JSON.parse(raw);
      if (last && last.at && (Date.now() - last.at) < 5000) return last;
    }
  } catch (e) {}
  /* لو فيل جول حجبنا (429/403) بنستنى ٣٠ ثانية قبل ما نحاول تاني، وبنسلّم آخر نسخة */
  try {
    const cool = await EZ_STATE.get('live:cool');
    if (cool && Number(cool) > Date.now()) {
      return Object.assign({}, last || { matches: [] }, { cool: true, at: (last && last.at) || Date.now() });
    }
  } catch (e) {}
  const out = [];
  const days = [cairoDate(new Date(Date.now() - 86400000)), cairoDate(new Date())];
  for (const day of days) {
    let j = null, blocked = false;
    try {
      const r = await fetch('https://www.filgoal.com/matches/AjaxList?date=' + day, { headers: { 'user-agent': 'ezbet-zaki-push/1.0', 'x-requested-with': 'XMLHttpRequest' } });
      if (r.status === 429 || r.status === 403) { blocked = true; }
      else if (r.ok) j = await r.json();
    } catch (e) { blocked = true; }
    if (blocked) {
      try { await EZ_STATE.put('live:cool', String(Date.now() + 30000), { expirationTtl: 120 }); } catch (e) {}
      return Object.assign({}, last || { matches: [] }, { cool: true, at: (last && last.at) || Date.now() });
    }
    const arr = Array.isArray(j) ? j : ((j && j.matches) || []);
    for (const m of arr) {
      const id = m.Id || m.id;
      if (!id) continue;
      const st = m.CurrentMatchStatus || {};
      const nm = String(st.MatchStatusName || st.Name || '');
      const done = /انتهت|بعد الترجيح|ألغيت|تأجلت/.test(nm);
      const pre = !nm || /لم تبدأ|بعد قليل/.test(nm);
      const compName = m.ChampionshipName || '';
      /* كرة القدم بس — فيل جول بيرجّع رياضات تانية (طائرة/سلة) في نفس الملف */
      if (/طائرة|سلة|يد|تنس|بينج/.test(compName)) continue;
      out.push({
        id: 'fg-' + id,
        home: norm(m.HomeTeamName), away: norm(m.AwayTeamName),
        hs: m.HomeScore == null ? '' : String(m.HomeScore),
        as: m.AwayScore == null ? '' : String(m.AwayScore),
        state: done ? 'post' : (pre ? 'pre' : 'in'),
        minute: done ? '' : fgMinute(m),
        comp: compName,
        kickoff: m.Date || '',
        venue: m.StadiumName || ''
      });
    }
  }
  /* ممنوع نرجّع نسخة أقدم: الدقيقة والنتيجة مابينقصوش أبدًا لنفس الماتش */
  const prevBy = {};
  ((last && last.matches) || []).forEach(function (m) { if (m && m.id) prevBy[m.id] = m; });
  out.forEach(function (m) {
    const p = prevBy[m.id];
    if (!p) return;
    if (m.state === 'in' && p.state === 'in') {
      const a = parseInt(String(p.minute || '').replace(/[^0-9]/g, ''), 10);
      const b = parseInt(String(m.minute || '').replace(/[^0-9]/g, ''), 10);
      if (isFinite(a) && (!isFinite(b) || a > b)) m.minute = String(a);
    }
    const ph = Number(p.hs), pa = Number(p.as), nh = Number(m.hs), na = Number(m.as);
    if (isFinite(ph) && isFinite(nh) && ph > nh) m.hs = String(ph);
    if (isFinite(pa) && isFinite(na) && pa > na) m.as = String(pa);
  });
  const o = { at: Date.now(), ts: new Date().toISOString(), matches: out };
  try { await EZ_STATE.put(key, JSON.stringify(o), { expirationTtl: 600 }); } catch (e) {}
  return o;
}


/* أحداث ماتش واحد للعرض اللحظي — كاش ٢٠ ثانية */
async function eventsFeed(id) {
  const key = 'evx:' + id;
  try {
    const raw = await EZ_STATE.get(key);
    if (raw) { const o = JSON.parse(raw); if (o && o.at && (Date.now() - o.at) < 20000) return o; }
  } catch (e) {}
  const list = await fgEvents(id);
  const o = { at: Date.now(), id: id, events: list };
  try { await EZ_STATE.put(key, JSON.stringify(o), { expirationTtl: 300 }); } catch (e) {}
  return o;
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
    if (u.pathname === '/events') {
      const o = await eventsFeed(u.searchParams.get('id') || '');
      return new Response(JSON.stringify(o), {
        headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }
      });
    }
    if (u.pathname === '/live') {
      const o = await liveFeed();
      return new Response(JSON.stringify(o), {
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'access-control-allow-origin': '*',
          'cache-control': 'no-store'
        }
      });
    }
    if (u.pathname === '/ver') return new Response(VER + ' ' + new Date().toISOString());
    if (u.pathname === '/run') {
      const r = await tick(env);
      return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } });
    }
    return new Response('ezbet-zaki push worker ok', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};
