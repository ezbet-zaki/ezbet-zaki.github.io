/* مُرسل إشعارات ماتشات عزبة زكي — Cloudflare Worker، كرون كل دقيقة */
const VER = 'v67-complaints';
const APP_ID = '71d3ffb3-872b-4015-8c1c-57fdbc1796ca';
const SITE = 'https://ezbet-zaki.github.io';
const ICON = SITE + '/icon-512.png';
/* أيقونة الإشعار الكبيرة (chrome_web_icon) حسب نوع الإشعار — ٢٥٦×٢٥٦، كحلي/ذهبي */
const ICONS = {
  weather: SITE + '/icon-notif-weather.png',
  news: SITE + '/icon-notif-news.png',
  sports: SITE + '/icon-notif-sports.png',
  match: SITE + '/icon-notif-sports.png',
  bulletin: SITE + '/icon-notif-news.png',
  default: ICON
};
function iconFor(kind) { return ICONS[kind] || ICONS.default; }

function norm(s) { return String(s || '').replace(/[\u0640\u064b-\u0652]/g, '').replace(/\s+/g, ' ').trim(); }
function teamTag(name) {
  const s = norm(name).toLowerCase();
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 'team_' + h.toString(36);
}
function matchTag(id) {
  const s = norm(String(id || '')).toLowerCase();
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 'match_' + h.toString(36);
}
function cairoDate(d) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
  const g = t => (p.find(x => x.type === t) || {}).value;
  return g('year') + '-' + g('month') + '-' + g('day');
}
/* هدنة الإشعارات: من ١٢ بالليل لـ٨ الصبح بتوقيت القاهرة مفيش إشعارات
   إلا لو فيه ماتش شغال فعليًا في اللحظة دي */
function cairoHour() {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hour12: false }).formatToParts(new Date());
  const h = (p.find(function (x) { return x.type === 'hour'; }) || {}).value;
  return parseInt(h, 10) % 24;
}
function quietNow() { return cairoHour() < 8; }

var FETCHES = 0;
var KV_OPS = 0;
var LAST_STAGE = 'start';
var SENDS_N = 0;
async function jget(url) {
  FETCHES++;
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
      /* فيل جول بيرجّع الوقت من غير توقيت — بنثبته على توقيت القاهرة عشان الإشعارات تطلع بالساعة الصح */
      kickoff: (m.Date && !/[+Z]/.test(String(m.Date))) ? (String(m.Date) + '+02:00') : (m.Date || ''),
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
  /* تلات أيام بس: النافذة الأوسع بتخلّص حد الـ subrequests بتاع الـ Worker وتوقف كل الإشعارات */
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

async function sendMatch(env, m, kind, tagOverride) {
  const key = env.ONESIGNAL_REST_KEY;
  if (!key) return 'no key';
  if (kind === 'news') {
    const body = { app_id: APP_ID, headings: { ar: 'عزبة زكي', en: 'Ezbet Zaki' },
      contents: { ar: m.body || '', en: m.body || '' }, chrome_web_icon: iconFor('news'), url: m.link || SITE, ttl: 86400 };
    const r = await fetch('https://api.onesignal.com/notifications?c=web', {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
      body: JSON.stringify(Object.assign({}, body, { included_segments: ['Total Users'] })) });
    return 'news:' + r.status + ' ' + (await r.text()).slice(0, 120);
  }
  const t1 = norm(m.home), t2 = norm(m.away);
  const filters = [];
  /* الأصفر والتبديلات: لمتابعي الماتش بس — متابعي الفريق زي ما هم مبياخدوش غير الجون والكروت الحمراء والنهاية */
  const matchOnly = (kind === 'yellow' || kind === 'sub');
  if (!matchOnly) {
    [t1, t2].forEach(function (t, i) {
      if (i) filters.push({ operator: 'OR' });
      filters.push({ field: 'tag', key: teamTag(t), relation: '=', value: '1' });
    });
  }
  /* أي حد متابع الماتش نفسه (وسم match_<id>) — بياخد كل الأحداث */
  if (m.id) {
    if (filters.length) filters.push({ operator: 'OR' });
    filters.push({ field: 'tag', key: matchTag(m.id), relation: '=', value: '1' });
  }
  /* النتيجة بتتحط جنب اسم كل فريق — ممنوع سطر «2 - 1» مجمّع (بيتقري مقلوب في RTL) */
  const scoreLine = t1 + ' ' + (m.hs || '0') + ' — ' + t2 + ' ' + (m.as || '0');
  const minTxt = String(m.minute || '').replace(/[^0-9+]/g, '');
  let head = '', body = '';
  if (kind === 'pre24') {
    head = 'ماتش فريقك ' + dayArCairo(m.kickoff);
    body = t1 + ' × ' + t2 + ' — ' + dayArCairo(m.kickoff) + ' ' + timeArCairo(m.kickoff) +
      (m.venue ? (' · ' + m.venue) : '') + (m.comp ? (' · ' + m.comp) : '');
  } else if (kind === 'pre3') {
    head = 'ماتش فريقك بعد شوية';
    body = t1 + ' × ' + t2 + ' — ' + timeArCairo(m.kickoff) +
      (m.venue ? (' · ' + m.venue) : '') + (m.comp ? (' · ' + m.comp) : '');
  } else if (kind === 'next') {
    const nx = m._next || {};
    head = 'ماتش فريقك الجاي';
    body = norm(nx.home) + ' × ' + norm(nx.away) + ' — ' + dayArCairo(nx.kickoff) + ' ' + timeArCairo(nx.kickoff) +
      (nx.venue ? (' · ' + nx.venue) : '') + (nx.comp ? (' · ' + nx.comp) : '');
  } else if (kind === 'remind') {
    head = 'ماتش ' + t1 + ' بعد نص ساعة';
    body = t1 + ' × ' + t2 + ' · ' + timeArCairo(m.kickoff) + (m.comp ? (' · ' + m.comp) : '') + ' — اضغط للتفاصيل';
  } else if (kind === 'start') {
    head = 'بدأ ماتش ' + t1;
    body = t1 + ' × ' + t2 + (m.comp ? (' · ' + m.comp) : '') + ' — النتيجة هتوصلك أول بأول';
  } else if (kind === 'goal') {
    head = m._goalTeam ? ('جون — ' + m._goalTeam) : 'جون!';
    body = (m._scorer || '') + (m._goalTeam ? (' — ' + m._goalTeam) : '') +
      ' — النتيجة ' + t1 + ' ' + (m.hs || '0') + '-' + (m.as || '0') + ' ' + t2 +
      (minTxt ? (' (د ' + minTxt + ')') : '');
  } else if (kind === 'ht') {
    head = 'نهاية الشوط الأول';
    body = scoreLine + ' — فاضل الشوط التاني';
  } else if (kind === 'h2') {
    head = 'بداية الشوط الثاني';
    body = scoreLine;
  } else if (kind === 'red' || kind === 'yellow') {
    const ev = m._ev || {};
    head = (kind === 'red') ? 'كارت أحمر' : 'كارت أصفر';
    body = (ev.player || m._redPlayer || '') +
      (ev.team || m._redTeam ? (' — ' + (ev.team || m._redTeam)) : '') +
      ((ev.minute != null ? ev.minute : m._redMinute) != null ? (' (د ' + (ev.minute != null ? ev.minute : m._redMinute) + ')') : '') +
      ' · ' + scoreLine;
  } else if (kind === 'sub') {
    const ev2 = m._ev || {};
    head = 'تبديل';
    body = (ev2.player || '') + (ev2.player2 ? (' ← ' + ev2.player2) : '') +
      (ev2.team ? (' — ' + ev2.team) : '') +
      (ev2.minute != null ? (' (د ' + ev2.minute + ')') : '') + ' · ' + scoreLine;
  } else {
    head = 'انتهى الماتش';
    body = scoreLine + (m.comp ? (' · ' + m.comp) : '');
  }
  /* إشعار الماتش المباشر: سطر واحد في شريط الإشعارات بيتحدّث لوحده.
     بنستخدم موضوع ثابت لكل ماتش (live-<id>) فكل تحديث بيستبدل اللي قبله
     بدل ما يتراكم عشر إشعارات. البداية والجون والشوط التاني والنهاية بس. */
  const LIVE_KINDS = { start: 1, goal: 1, ht: 1, h2: 1, ft: 1 };
  const isLive = !!LIVE_KINDS[kind] && !!m.id;
  if (isLive) {
    const evTxt = (kind === 'goal')
      ? ((m._scorer ? (m._scorer + ' — ') : '') + (m._goalTeam ? (m._goalTeam + ' ') : '') + 'جون')
      : head;
    head = scoreLine;
    body = evTxt + (minTxt ? (' · د ' + minTxt) : '');
  }
  const base = {
    app_id: APP_ID,
    headings: { ar: head, en: head },
    contents: { ar: body, en: body },
    chrome_web_icon: iconFor('match'),
    /* قرار زياد (٢٤ ديسمبر): كل حدث يطلع إشعار جديد لوحده بتنبيه — مفيش topic ثابت
       عشان كروم ما يستبدلش الكارت القديم. */
    web_push_topic: uniq('wpt'),
    big_picture: m.homeLogo || ICON,
    url: (kind === 'next' && m._next && m._next.id)
      ? (SITE + '/match.html?fg=' + encodeURIComponent(String(m._next.id)))
      : (m.link || (m.id ? (SITE + '/match.html?fg=' + encodeURIComponent(String(m.id))) : SITE)),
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
  const withFilter = Object.assign({}, base, { filters: tagOverride ? [{ field: 'tag', key: tagOverride, relation: '=', value: '1' }] : filters });
  const res = await post(withFilter);
  return res.status + ' ' + res.text.slice(0, 120);
}




/* أحداث الماتش من صفحة فيل جول (هدف/كارت أحمر) — كاش دقيقة لكل ماتش */
async function fgEvents(id) {
  const key = 'ev:' + id;
  try {
    const raw = await stGet(key);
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
    if (t === 'هدف' || t === 'هدف عكسي') kind = 'goal';
    /* ركلة الجزاء الممنوحة مش هدف — الهدف الحقيقي بييجي كحدث «إحراز ركلة جزاء» */
    else if (t === 'إحراز ركلة جزاء' || t === 'احراز ركلة جزاء') kind = 'goal';
    else if (t === 'ضربة جزاء' || t === 'ركلة جزاء') kind = 'pen';
    else if (t === 'بطاقة حمراء') kind = 'red';
    else if (t === 'بطاقة صفراء') kind = 'yellow';
    else if (t === 'تبديل') kind = 'sub';
    else if (t === 'إصابة') kind = 'injury';
    out.push({ kind, type: t, player: e.PlayerAName || '', player2: e.PlayerBName || '',
      team: e.TeamName || '', minute: e.CalculatedTime || e.Time || '',
      extra: e.CalculatedAdditionalTime || 0, id: e.Id });
  }
  await stPut(key, { at: Date.now(), list: out }, 300);
  return out;
}

/* شيل وسم الماتش من كل الاشتراكات — عشان المتابعة تتلغى لوحدها بعد نهاية الماتش */
async function clearMatchTag(env, id) {
  const key = env.ONESIGNAL_REST_KEY;
  if (!key || !id) return 'skip';
  const tag = matchTag(id);
  let off = 0, cleared = 0, seen = 0;
  for (let round = 0; round < 10; round++) {
    const r = await fetch('https://onesignal.com/api/v1/players?app_id=' + APP_ID + '&limit=300&offset=' + off, { headers: { authorization: 'Basic ' + key } });
    if (!r.ok) break;
    const j = await r.json().catch(function () { return null; });
    const ps = (j && j.players) || [];
    if (!ps.length) break;
    seen += ps.length;
    for (const p of ps) {
      if (p.tags && p.tags[tag]) {
        try {
          await fetch('https://onesignal.com/api/v1/players/' + p.id, {
            method: 'PUT',
            headers: { authorization: 'Basic ' + key, 'content-type': 'application/json' },
            body: JSON.stringify({ app_id: APP_ID, tags: { [tag]: '' } })
          });
          cleared++;
        } catch (e) {}
      }
    }
    if (ps.length < 300) break;
    off += 300;
  }
  return 'cleared ' + cleared + '/' + seen;
}

/* حد الطلبات في الاستدعاء ٥٠ — بنسقّف عدد الإشعارات في الدورة الواحدة،
   وأي حدث ما اتبعتش بيفضل مسجّل إنه لسه ما اتبعتش ويروح في الدورة اللي بعدها */
var MAX_SENDS = 3;
var SENDS = 0;

async function send(env, m, kind, tagOverride) {
  /* هدنة الليل: مفيش إشعار لماتش مش شغال دلوقتي بين ١٢ و٨ الصبح */
  if (quietNow() && m.state !== 'in' && !m._force) return 'quiet-skip';
  /* كل إشعار = طلب واحد. بنعدّهم عشان الاستدعاء ما يعدّيش حد الـ٥٠ طلب */
  SENDS++; SENDS_N++;
  return sendMatch(env, m, kind, tagOverride);
}

async function tick(env) {
  SENDS = 0;
  if (!(await kvWritable(env))) return { skipped: 'kv-readonly' };
  /* مصدر واحد للنتايج والأسماء: فيل جول (عربي، وبيتحدث كل دقيقة) —
     عشان كده مفيش تكرار من مصدرين ومفيش أسماء إنجليزي في الإشعارات. */
  /* حد الطلبات في الاستدعاء الواحد ٥٠ (والـ KV بيتحسب منها)، وكان بيخلص على
     ماتشات الأقسام الأدنى والفرق الصغيرة فإشعارات ماتشات الأهلي/الزمالك متوصلش.
     بنعالج الأول الماتشات المباشرة، وبعدين المهمة بس. */
  LAST_STAGE = 'filgoal';
  const allRaw = await filgoalAllDays();
  const IMPORTANT = /الدوري المصري|أبطال أفريقيا|الكونفدرالية|دوري أبطال أوروبا|الدوري الإنجليزي|الدوري الإسباني|الدوري الإيطالي|الدوري الألماني|كأس مصر|كأس السوبر/;
  const SKIP = /القسم الثاني|القسم الثالث|دوري القسم|سيدات|ناشئين|شباب|تحت \d+/;
  const all = allRaw
    .filter(function (m) { return !SKIP.test(String(m.comp || '') + ' ' + String(m.home || '') + ' ' + String(m.away || '')); })
    .filter(function (m) { return IMPORTANT.test(String(m.comp || '')) || m.state === 'in'; })
    .sort(function (a, b) {
      var rank = function (m) { return m.state === 'in' ? 0 : (m.state === 'pre' ? 1 : 2); };
      return rank(a) - rank(b);
    });
  const now = Date.now();
  const sent = [];
  var todayK = cairoDate(new Date());
  var yestK = cairoDate(new Date(Date.now() - 86400000));
  /* خريطة واحدة لكل حالات الماتشات: عملية KV واحدة بدل عمليتين لكل ماتش
     (عمليات KV بتتحسب في حد الطلبات، وكانت بتعدّي الـ٥٠) */
  LAST_STAGE = 'map';
  var MAP = (await stGet('m:all')) || {};
  var MAP_BEFORE = JSON.stringify(MAP);
  for (const m of all) {
    if (SENDS >= MAX_SENDS) break;   /* خلصت ميزانية الطلبات في الدورة دي — الباقي في اللي بعدها */
    if (!m.home || !m.away) continue;
    /* عمليات KV بتتحسب ضمن حد الطلبات — بنعالج ماتشات النهاردة وامبارح بس */
    var mk = String(m.kickoff || '').slice(0, 10);
    if (mk && mk !== todayK && mk !== yestK) continue;
    const k = 'm:' + m.id;
    const prev = MAP[k] || null;
    const kick = Date.parse(m.kickoff);
    /* ماتش بدأ من أكتر من ٣ ساعات ونص = خلص: مفيش أي إشعار جديد عنه */
    const oldMatch = isFinite(kick) && (now - kick) > 3.5 * 3600000;
    const cur = {
      state: m.state,
      hs: m.hs, as: m.as,
      kickoff: m.kickoff,
      reminded: prev ? !!prev.reminded : false,
      pre24: prev ? !!prev.pre24 : false,
      pre3: prev ? !!prev.pre3 : false,
      nextSent: prev ? !!prev.nextSent : false,
      goalSent: (prev && prev.goalSent) || '',
      pending: '',
      half: (prev && prev.half) || '',
      redSent: (prev && prev.redSent) || []
    };

    /* ٠) إشعارات متابعة الفريق: ٢٤ ساعة قبل + ٢–٣ ساعات قبل + الماتش الجاي بعد النهاية */
    if (m.state === 'pre' && isFinite(kick)) {
      const hrs = (kick - now) / 3600000;
      /* أول مرة نشوف الماتش: لو إحنا جوّه النافذة أصلاً، منبعتش مرحلة فاتت */
      if (!prev && hrs <= 24) cur.pre24 = true;
      if (!prev && hrs <= 3) { cur.pre3 = true; cur.pre24 = true; }
      if (!cur.pre24 && hrs <= 24 && hrs > 3) {
        cur.pre24 = true;
        sent.push({ m: m.id, kind: 'pre24', res: await send(env, m, 'pre24') });
      }
      if (!cur.pre3 && hrs <= 3 && hrs > 0.5) {
        cur.pre3 = true;
        sent.push({ m: m.id, kind: 'pre3', res: await send(env, m, 'pre3') });
      }
    }
    /* الماتش الجاي للفريقين أول ما الماتش يخلص */
    if (!oldMatch && prev && prev.state !== 'post' && m.state === 'post' && !cur.nextSent) {
      cur.nextSent = true;
      let nx = null;
      for (const x of all) {
        if (x.state !== 'pre' || !isFinite(Date.parse(x.kickoff))) continue;
        if (Date.parse(x.kickoff) <= now) continue;
        if (x.id === m.id) continue;
        if (norm(x.home) === norm(m.home) || norm(x.away) === norm(m.home) ||
            norm(x.home) === norm(m.away) || norm(x.away) === norm(m.away)) {
          if (!nx || Date.parse(x.kickoff) < Date.parse(nx.kickoff)) nx = x;
        }
      }
      if (nx) {
        m._next = nx;
        sent.push({ m: m.id, kind: 'next', res: await send(env, m, 'next') });
      }
    }

    /* ١) تذكير قبل الماتش بساعتين — مرة واحدة بس لكل ماتش */
    if (!cur.reminded && m.state === 'pre' && isFinite(kick) && now >= kick - 30 * 60 * 1000 && now < kick) {
      cur.reminded = true;
      sent.push({ m: m.id, kind: 'remind', res: await send(env, m, 'remind') });
    }

    /* ٢) انطلاق المباراة */
    if (prev && prev.state !== 'in' && m.state === 'in' && !oldMatch) {
      sent.push({ m: m.id, kind: 'start', res: await send(env, m, 'start') });
    }

    /* ٣) الجول: لازم النتيجة تتغير من أرقام لأرقام، ونتأكد إنها ثبتت
       في الدورة اللي بعدها قبل ما نبعت — عشان مفيش «جووول» وهمي. */
    const scoreKey = (m.hs !== '' && m.as !== '') ? (m.hs + '-' + m.as) : '';
    const prevScore = prev ? (String(prev.hs) + '-' + String(prev.as)) : '';
    /* لازم النتيجة القديمة تكون أرقام حقيقية، ومجموع الأهداف أكبر من صفر —
       عشان مفيش «جون» وهمي لما النتيجة القديمة تكون ضايعة أو الماتش ٠-٠ */
    const prevHasScore = /^\d+-\d+$/.test(prevScore);
    const hasGoal = /^\d+-\d+$/.test(scoreKey) && (parseInt(scoreKey.split('-')[0], 10) + parseInt(scoreKey.split('-')[1], 10)) > 0;
    if (!oldMatch && m.state === 'in' && scoreKey && hasGoal && prev && prevHasScore && prev.pending === scoreKey) {
      /* النتيجة الجديدة ثبتت دورتين ورا بعض — دلوقتي بس بنبعت الجول */
      if (cur.goalSent !== scoreKey) {
        cur.goalSent = scoreKey;
        sent.push({ m: m.id, kind: 'goal', res: await send(env, m, 'goal') });
      }
      cur.pending = '';
    } else if (m.state === 'in' && scoreKey && prev && prev.state === 'in' && prevHasScore && prevScore !== scoreKey) {
      /* تغيّر جديد: بنسجله ونستنى تأكيد الدورة الجاية (عشان مفيش جول وهمي) */
      cur.pending = scoreKey;
    } else if (prev && prev.pending && prev.pending !== scoreKey) {
      cur.pending = '';           /* النتيجة رجعت أو اتغيرت تاني — بنلغي */
    }

    /* ٣ب) نهاية الشوط الأول وبداية التاني */
    const stName = String(m.statusName || '');
    const wasHalf = (prev && prev.half) || '';
    if (!oldMatch && m.state === 'in' && prev && /بين الشوطين|نهاية الشوط/.test(stName) && wasHalf !== 'ht') {
      cur.half = 'ht';
      sent.push({ m: m.id, kind: 'ht', res: await send(env, m, 'ht') });
    } else if (!oldMatch && m.state === 'in' && /الشوط الثاني/.test(stName) && wasHalf === 'ht') {
      cur.half = 'h2';
      sent.push({ m: m.id, kind: 'h2', res: await send(env, m, 'h2') });
    }

    /* ٣ج) اسم الهداف + الكروت الحمراء (من أحداث فيل جول، مرة واحدة لكل حدث) */
    if (m.state === 'in' && prev) {
      LAST_STAGE = 'events:' + m.id;
      const evs = await fgEvents(m.id);
      const goals = evs.filter(function (e) { return e.kind === 'goal'; });
      if (goals.length) {
        const g = goals[goals.length - 1];
        m._scorer = g.player || '';
        m._goalTeam = g.team || '';
        m._goalMinute = g.minute;
      }
      /* كل حدث مش جون (كروت/تبديلات) بيتبعت مرة واحدة بلحظته — والجون ليه مساره المؤكد بالنتيجة */
      /* أي حدث بيظهر متأخر لماتش خلص بيتسجل بس ومش بيتبعت */
      const isSeed = !(prev && prev.evSent) || oldMatch;   /* أول دورة بعد التحديث: نسجّل الأحداث القديمة من غير ما نبعت */
      const evSent = (prev && prev.evSent) || [];
      for (const ev of evs) {
        const k2 = String(ev.kind) + '@' + String(ev.minute) + '@' + String(ev.extra || 0) + '@' + norm(ev.player) + '@' + norm(ev.team);
        if (evSent.indexOf(k2) > -1) continue;
        if (ev.kind === 'goal' || ev.kind === 'own' || ev.kind === 'pen') { evSent.push(k2); continue; }
        if (['yellow', 'red', 'sub'].indexOf(ev.kind) === -1) { evSent.push(k2); continue; }
        if (SENDS >= MAX_SENDS) break;   /* ميزانية الطلبات خلصت — الحدث ده هيتسجل الدورة الجاية */
        evSent.push(k2);
        if (isSeed) continue;
        m._ev = ev;
        sent.push({ m: m.id, kind: ev.kind, res: await send(env, m, ev.kind) });
      }
      cur.evSent = evSent;
      cur.redSent = evSent;
    }

    /* ٤) نتيجة الماتش */
    if (!oldMatch && prev && prev.state !== 'post' && m.state === 'post') {
      sent.push({ m: m.id, kind: 'end', res: await send(env, m, 'end') });
      /* الماتش خلص: نشيل وسم المتابعة فورًا بعد ما إشعار النهاية اتبعت */
      try { sent.push({ m: m.id, kind: 'untag', res: await clearMatchTag(env, m.id) }); } catch (e) {}
    }

    cur.at = Date.now();
    MAP[k] = cur;
  }
  /* تنضيف أي حالة أقدم من ٣ أيام */
  var cut = Date.now() - 3 * 86400000;
  Object.keys(MAP).forEach(function (kk) { if (!MAP[kk] || !MAP[kk].at || MAP[kk].at < cut) delete MAP[kk]; });
  LAST_STAGE = 'put';
  /* الكتابة بس لما الحالة تتغير فعلاً — الحصة المجانية ١٠٠٠ كتابة في اليوم،
     والكتابة كل دقيقة لوحدها بتخلصها قبل آخر اليوم */
  var MAP_JSON = JSON.stringify(MAP);
  if (MAP_JSON !== MAP_BEFORE) {
    var okPut = await stPut('m:all', MAP, 172800);
    /* لو الكتابة رفضت (حصة خلصت) نقفل الإرسال فورًا من الدورة الجاية */
    if (!okPut) { KV_OK = false; KV_CHECK_AT = Date.now(); }
  }
  LAST_STAGE = 'after-put';
  return { matches: all.length, sent, newsSent: null };
}

/* أخبار الرياضة الجديدة من news.json — إشعار مرة واحدة لكل خبر */
/* إشعار الصبح: ماتشات النهاردة للفرق اللي المستخدم بیتابعها (OneSignal tags) */

/* ===== حالة مؤقتة على Cache API بدل KV =====
   KV في الخطة المجانية حده 1000 كتابة في اليوم، والكرون كل دقيقة بيكتب لكل ماتش
   فكان بيخلص نص اليوم وتقف إشعارات الماتشات. الكاش ملهوش الحد ده. */
let ENV = null;
/* الحالة في KV (EZ_STATE). الكتابة بتحصل بس لما الحالة تتغير، فالحد المجاني بيكفي.
   ملاحظة: Cache API مش بيحفظ بين الطلبات في الـworker ده (اتأكدنا بالتجربة)، فمينفعش نعتمد عليه. */
async function stGet(k) {
  KV_OPS++;
  try { return await ENV.EZ_STATE.get(k, 'json'); } catch (e) { return null; }
}
/* فحص سريع: هل KV بتقبل كتابة دلوقتي؟
   لو الحصة اليومية خلصت، أي إشعار بيتبعت مش هيتسجل → السايكل اللي بعده يبعته تاني.
   عشان كده لو الكتابة مرفوضة بنوقف الدورة كلها من غير أي إرسال. */
var KV_OK = null, KV_CHECK_AT = 0;
async function kvWritable(env) {
  /* بنفحص بالقراءة الأول (رخيصة) وبنسجل نتيجة الكتابة آخر مرة اتجربت.
     الفحص نفسه بيكتب بس لو عدّى ١٠ دقايق من آخر فحص — عشان ما يحرقش حصة الكتابة */
  if (KV_OK !== null && (Date.now() - KV_CHECK_AT) < 600000) return KV_OK;
  KV_CHECK_AT = Date.now();
  try {
    await env.EZ_STATE.put('kv:probe', String(Date.now()), { expirationTtl: 120 });
    KV_OK = true;
  } catch (e) {
    KV_OK = false;
  }
  return KV_OK;
}

async function stPut(k, obj, ttl) {
  KV_OPS++;
  try { await ENV.EZ_STATE.put(k, JSON.stringify(obj), { expirationTtl: ttl || 172800 }); return true; }
  catch (e) { return false; }
}

const SECURE_PUSH = false; /* يتحول true الصبح بعد ما وكيل النشر يبعت x-push-key */
function pushKeyOk(req, env) {
  if (!SECURE_PUSH) return true;
  const k = String(req.headers.get('x-push-key') || '');
  return !!env.PUSH_KEY && k.length > 0 && k === env.PUSH_KEY;
}
function uniq(kind) {
  return kind + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}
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
function dayArCairo(iso) {
  try {
    const d = new Date(iso);
    const today = cairoDate(new Date());
    const tomorrow = cairoDate(new Date(Date.now() + 86400000));
    const dk = cairoDate(d);
    if (dk === tomorrow) return 'بكرة';
    if (dk === today) return 'النهاردة';
    return new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', weekday: 'long' }).format(d).replace(/\u200f/g, '');
  } catch (e) { return ''; }
}

async function morningDigest(env, force) {
  const now = cairoNow();
  const today = cairoDate(new Date());
  const key = 'morning:' + today;
  if (!force) {
    if (now.h !== 9) return { skipped: 'not 9am' };
    if (await stGet(key)) return { skipped: 'already sent today' };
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
  await stPut(key, { at: Date.now(), n: out.length }, 172800);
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
    chrome_web_icon: iconFor('match'),
    web_push_topic: uniq('wpt'),
    big_picture: m.homeLogo || ICON,
    url: SITE + '/match.html?fg=' + encodeURIComponent(m.id),
    ttl: 21600,
  };
  const r = await fetch('https://api.onesignal.com/notifications?c=web', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
    body: JSON.stringify(Object.assign({}, payload, { filters: filters }))
  });
  return r.status + ' ' + (await r.text()).slice(0, 100);
}

/* كل خبر جديد على الموقع = إشعار واحد لكل المتابعين (مش بس القسم اللي بيتابعوه).
   منع التكرار بمفتاح ثابت 'n:<id>' في الكاش، ومفيش إشعارين لنفس الخبر مهما اتشغل السكريبت. */
const NEWS_SEED_KEY = 'nseed:v3';
function newsLead(n) {
  let t = String(n.excerpt || '').replace(/\s+/g, ' ').trim();
  if (!t) {
    const b = (n.blocks || []).filter(function (x) { return x && x.kind === 'p' && x.text; })[0];
    t = b ? String(b.text).replace(/\s+/g, ' ').trim() : '';
  }
  if (t.length > 170) t = t.slice(0, 167) + '…';
  return t;
}
function newsHead(n) {
  const t = String(n.title || '').replace(/\s+/g, ' ').trim();
  return t.length > 70 ? t.slice(0, 67) + '…' : t;
}
async function sendNews(env, n, sec, tagOverride) {
  const key = env.ONESIGNAL_REST_KEY;
  if (!key) return 'no key';
  const head = newsHead(n);
  const body = newsLead(n) || ('خبر جديد في ' + (SEC_LABEL[sec] || 'الموقع'));
  const payload = {
    app_id: APP_ID,
    headings: { ar: head, en: 'Ezbet Zaki' },
    contents: { ar: body, en: 'New on the site' },
    chrome_web_icon: iconFor('news'),
    web_push_topic: uniq('news'),
    url: SITE + '/news-' + encodeURIComponent(n.id) + '.html',
    priority: 10,
    ttl: 86400
  };
  if (tagOverride) payload.filters = [{ field: 'tag', key: tagOverride, relation: '=', value: '1' }];
  else payload.included_segments = ['Total Users'];
  const r = await fetch('https://api.onesignal.com/notifications?c=web', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
    body: JSON.stringify(payload)
  });
  const t = await r.text();
  return r.status + ' ' + t.slice(0, 110);
}
async function sendNewsDigest(env, count) {
  const key = env.ONESIGNAL_REST_KEY;
  if (!key) return 'no key';
  const head = count + ' أخبار جديدة على الموقع';
  const body = 'نزل ' + count + ' خبر جداد على موقع عزبة زكي — اضغط تشوفهم';
  const r = await fetch('https://api.onesignal.com/notifications?c=web', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
    body: JSON.stringify({
      app_id: APP_ID,
      headings: { ar: head, en: 'Ezbet Zaki' },
      contents: { ar: body, en: body },
      chrome_web_icon: iconFor('news'),
      web_push_topic: uniq('digest'),
      url: SITE + '/',
      priority: 10,
      ttl: 86400,
      included_segments: ['Total Users']
    })
  });
  const t = await r.text();
  return r.status + ' ' + t.slice(0, 110);
}
async function newsTick(env) {
  if (!(await kvWritable(env))) return { skipped: 'kv-readonly' };
  const j = await jget(SITE + '/news.json?t=' + Date.now());
  const stories = (j && j.stories) || [];
  if (!stories.length) return { skipped: 'no news' };
  /* كل الأخبار اللي اتبعتت في مفتاح واحد — قبل كده كان لكل خبر مفتاح لوحده،
     وده كان بيستهلك ٦٠ عملية KV في الدورة ويعدّي حد Cloudflare (٥٠) فالدورة تقع */
  /* stGet بيرجّع JSON متحلّل أصلًا (get(k,'json')) — فممنوع JSON.parse تاني،
     وده كان بيخلي القائمة ترجع فاضية كل مرة والنفس الأخبار تتبعت تاني */
  let seen = [];
  try { seen = (await stGet('news:seen')) || []; } catch (e) { seen = []; }
  if (!Array.isArray(seen)) seen = [];
  /* أول تشغيل بعد النشر: نعلّم الأخبار القديمة كمرسلة من غير ما نبعت حاجة */
  if (!(await stGet(NEWS_SEED_KEY))) {
    let n = 0;
    for (const st of stories) {
      const id = String((st && st.id) || '');
      if (!id || seen.indexOf(id) > -1) continue;
      const when0 = Date.parse(st.published || '');
      if (isFinite(when0) && (Date.now() - when0) < 30 * 60 * 1000) continue;
      seen.push(id); n++;
    }
    await stPut('news:seen', seen.slice(-120), 60 * 86400);
    await stPut(NEWS_SEED_KEY, { at: Date.now(), n: n }, 60 * 86400);
    return { seeded: n };
  }
  const fresh = [];
  for (const st of stories.slice(0, 30)) {
    const id = String((st && st.id) || '');
    if (!id || seen.indexOf(id) > -1) continue;
    const sec = String(st.section || '');
    if (!sec || !SEC_LABEL[sec]) { seen.push(id); continue; }
    const when = Date.parse(st.published || '');
    if (isFinite(when) && (Date.now() - when) > 3 * 3600 * 1000) { seen.push(id); continue; }
    fresh.push(st);
  }
  if (!fresh.length) {
    return { sent: 0 };
  }
  /* هدنة الليل: الأخبار تستنى لحد ٨ الصبح */
  if (quietNow()) return { quiet: fresh.length };
  /* لو نزل أكتر من ٤ أخبار مرة واحدة: إشعار واحد مجمع بدل رشقة إشعارات */
  if (fresh.length > 4) {
    const res = await sendNewsDigest(env, fresh.length);
    for (const st of fresh) seen.push(String(st.id));
    var okD = await stPut('news:seen', seen.slice(-120), 60 * 86400);
    if (!okD) { KV_OK = false; KV_CHECK_AT = Date.now(); }
    return { digest: fresh.length, res: res };
  }
  const out = [];
  for (const st of fresh) {
    const res = await sendNews(env, st, String(st.section || ''));
    out.push({ id: st.id, res: res });
    seen.push(String(st.id));
    await new Promise(function (r) { setTimeout(r, 1200); });
  }
  var okSeen = await stPut('news:seen', seen.slice(-120), 60 * 86400);
  if (!okSeen) { KV_OK = false; KV_CHECK_AT = Date.now(); }
  return { sent: out };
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
/* كاش الفيد اللحظي في الذاكرة مش في KV: صفحة الموقع بتسأل كل ١٠ ثواني،
   والكتابة في KV كل ٥ ثواني لوحدها بتخلص حصة الكتابة اليومية (١٠٠٠) في ساعات */
let LIVE_MEM = null;
async function liveFeed() {
  const key = 'live:' + cairoDate(new Date());
  let last = LIVE_MEM;
  if (last && last.at && (Date.now() - last.at) < 8000) return last;
  /* لو فيل جول حجبنا (429/403) بنستنى ٣٠ ثانية قبل ما نحاول تاني، وبنسلّم آخر نسخة */
  try {
    const cool = await stGet('live:cool');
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
      await stPut('live:cool', String(Date.now() + 30000), 120);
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
  LIVE_MEM = o;               /* ذاكرة الـ isolate — من غير أي كتابة KV */
  return o;
}


/* أحداث ماتش واحد للعرض اللحظي — كاش ٢٠ ثانية */
async function eventsFeed(id) {
  const key = 'evx:' + id;
  try {
    const raw = await stGet(key);
    if (raw) { const o = JSON.parse(raw); if (o && o.at && (Date.now() - o.at) < 20000) return o; }
  } catch (e) {}
  const list = await fgEvents(id);
  const o = { at: Date.now(), id: id, events: list };
  await stPut(key, o, 300);
  return o;
}

/* ===== إشعارات الطقس — لكل منطقة على حدة، وللمتابعين بس (وسم area_) ===== */
const SEC_LABEL = { ezba: 'أخبار العزبة', sherbin: 'أخبار شربين', dakahlia: 'أخبار الدقهلية', accidents: 'الحوادث', sports: 'الرياضة', variety: 'المنوعات', damietta: 'أخبار دمياط', education: 'تعليم' };
const AREAS = [
  ['ezba', 'عزبة زكي', 31.1930, 31.5380],
  ['sherbin', 'شربين', 31.2039, 31.5255],
  ['kafr', 'كفر الترعة الجديد', 31.1900, 31.5400],
  ['mansoura', 'المنصورة', 31.0409, 31.3785],
  ['damietta', 'دمياط', 31.4165, 31.8133],
  ['portsaid', 'بورسعيد', 31.2653, 32.3019],
  ['cairo', 'القاهرة', 30.0444, 31.2357],
  ['delta', 'الدلتا', 30.7885, 30.9982]
];
function secTag(id) {
  const s = norm(id).toLowerCase();
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 'sec_' + h.toString(36);
}
function areaTag(id) {
  const s = norm(id).toLowerCase();
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 'area_' + h.toString(36);
}
function wxWord(c) {
  c = Number(c);
  if (c === 0) return 'الجو صافي';
  if (c === 1) return 'صافي غالبًا';
  if (c === 2) return 'غيوم متفرقة';
  if (c === 3) return 'غائم';
  if (c === 45 || c === 48) return 'شبورة';
  if (c >= 51 && c <= 57) return 'رذاذ خفيف';
  if (c >= 61 && c <= 67) return 'مطر';
  if (c >= 71 && c <= 77) return 'تلج';
  if (c >= 80 && c <= 82) return 'مطر متقطع';
  if (c >= 95) return 'عواصف رعدية';
  return 'الجو متقلب';
}
function cairoHourNow() {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hour12: false }).format(new Date()));
}
async function wxData(lat, lon, date) {
  const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
    '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m' +
    '&hourly=temperature_2m' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code,wind_speed_10m_max' +
    '&timezone=Africa%2FCairo&forecast_days=2';
  const j = await jget(u);
  if (!j || !j.daily || !j.daily.time || !j.daily.time.length) return null;
  const cur = j.current || {};
  const d = j.daily;
  let i0 = d.time.indexOf(date);
  if (i0 < 0) i0 = 0;
  const num = v => (v === null || v === undefined || isNaN(Number(v))) ? null : Number(v);
  const tmax = num((d.temperature_2m_max || [])[i0]);
  const tmin = num((d.temperature_2m_min || [])[i0]);
  if (tmax === null || tmin === null) return null;
  const rain = Math.round(num((d.precipitation_probability_max || [])[i0]) || 0);
  const windmax = Math.round(num((d.wind_speed_10m_max || [])[i0]) || 0);
  const code = (cur.weather_code !== null && cur.weather_code !== undefined) ? cur.weather_code : (d.weather_code || [])[i0];
  const tnow = Math.round(num(cur.temperature_2m) !== null ? num(cur.temperature_2m) : tmax);
  const hum = Math.round(num(cur.relative_humidity_2m) || 0);
  const wind = Math.round(num(cur.wind_speed_10m) || 0);
  /* أعلى حرارة متوقعة من دلوقتي لآخر اليوم — منها بنقول هتزيد ولا لأ */
  const hours = (j.hourly && j.hourly.time) || [];
  const temps = (j.hourly && j.hourly.temperature_2m) || [];
  const hNow = cairoHourNow();
  let peak = null, peakH = null;
  for (let i = 0; i < hours.length; i++) {
    const hs = String(hours[i]);
    if (hs.slice(0, 10) !== date) continue;
    const hh = Number(hs.slice(11, 13));
    if (hh < hNow) continue;
    const t = num(temps[i]);
    if (t === null) continue;
    if (peak === null || t > peak) { peak = t; peakH = hh; }
  }
  if (peak === null) { peak = tmax; peakH = null; }
  return { tnow, tmax: Math.round(tmax), tmin: Math.round(tmin), rain, wind, windmax, hum, cond: wxWord(code), peak: Math.round(peak), peakH };
}
function wxBody(kind, o) {
  const p = [];
  p.push('دلوقتي ' + o.tnow + '°');
  p.push('العظمى ' + o.tmax + '° والصغرى ' + o.tmin + '°');
  p.push(o.cond);
  if (o.peak >= o.tnow + 2 && o.peakH !== null) {
    p.push('الحرارة لسه هتزيد لحد ' + o.peak + '° حوالي الساعة ' + o.peakH + ':00');
  } else if (o.tnow >= o.tmax - 1) {
    p.push('دي أعلى حرارة النهاردة');
  } else if (o.peakH === null) {
    p.push('أعلى حرارة النهاردة ' + o.tmax + '° وعدّت خلاص');
  } else {
    p.push('مش هتزيد كتير عن كده');
  }
  if (o.rain >= 20) p.push('احتمال مطر ' + o.rain + '%');
  p.push('رياح ' + o.wind + ' كم/س' + (o.windmax > o.wind + 5 ? ' (لحد ' + o.windmax + ')' : ''));
  if (o.hum > 0) p.push('رطوبة ' + o.hum + '%');
  return p.join(' · ');
}
function sectionTag(slug) {
  const s = norm(slug).toLowerCase();
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return 'sec_' + h.toString(36);
}
/* تنبيه صيانة: لو دورة الإشعارات وقعت (حد الطلبات أو KV) بيوصل إشعار لصاحب الموقع
   مرة واحدة في الساعة على الأكثر — عشان المشكلة ما تعديش صامتة زي ٢٧ ديسمبر */
async function alertOnce(env, where, e) {
  try {
    const msg = String((e && e.message) || e || 'خطأ').slice(0, 140);
    const last = await stGet('alert:' + where);
    if (last && (Date.now() - Number(last)) < 3600000) return 'muted';
    await stPut('alert:' + where, String(Date.now()), 7200);
    const key = env.ONESIGNAL_REST_KEY;
    if (!key) return 'no key';
    const r = await fetch('https://api.onesignal.com/notifications?c=web', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
      body: JSON.stringify({
        app_id: APP_ID,
        headings: { ar: 'تنبيه صيانة — عزبة زكي', en: 'maintenance' },
        contents: { ar: 'دورة الإشعارات (' + where + ') وقعت: ' + msg, en: 'worker tick failed: ' + msg },
        chrome_web_icon: ICON, url: SITE + '/',
        web_push_topic: uniq('alert'), ttl: 43200,
        included_segments: ['Subscribed Users']
      })
    });
    return r.status + ' ' + (await r.text()).slice(0, 100);
  } catch (x) { return 'alert failed'; }
}

async function sendRaw(env, tag, head, body, url, collapse) {
  const key = env.ONESIGNAL_REST_KEY;
  if (!key) return 'no key';
  const r = await fetch('https://api.onesignal.com/notifications?c=web', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
    body: JSON.stringify({
      app_id: APP_ID,
      headings: { ar: head, en: head },
      contents: { ar: body, en: body },
      chrome_web_icon: ICON,
      /* web_push_topic فريد لكل إشعار: من غيره OneSignal بيستخدم appId كـ tag
         وكروم بيستبدل كل إشعار باللي قبله (OneSignal-Website-SDK issue #857) */
      web_push_topic: uniq('wpt'),
      url: url || SITE,
      priority: 10,
      ttl: 43200,
      filters: [{ field: 'tag', key: tag, relation: '=', value: '1' }]
    })
  });
  const t = await r.text();
  return r.status + ' ' + t.slice(0, 120);
}
async function sendArea(env, tag, head, body, topic) {
  const key = env.ONESIGNAL_REST_KEY;
  if (!key) return 'no key';
  const r = await fetch('https://api.onesignal.com/notifications?c=web', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
    body: JSON.stringify({
      app_id: APP_ID,
      headings: { ar: head, en: head },
      contents: { ar: body, en: body },
      chrome_web_icon: iconFor('weather'),
      /* topic فريد لكل منطقة + كل ساعة: يمنع أي استبدال بين مناطق مختلفة */
      web_push_topic: topic || uniq('wpt'),
      url: SITE + '/weather.html',
      priority: 10,
      ttl: 43200,
      /* للمتابعين المنطقة دي بس — مفيش أي إرسال لكل المشتركين */
      filters: [{ field: 'tag', key: tag, relation: '=', value: '1' }]
    })
  });
  return r.status + ' ' + (await r.text()).slice(0, 120);
}
async function weatherDigest(env, kind) {
  /* حماية إضافية: مفيش إشعار طقس بين ١٢ بالليل و٦ الصبح (قرار ٢٩ ديسمبر) */
  if (kind !== 'test' && cairoHour() < 6) return { skipped: 'night-quiet' };
  const date = cairoDate(new Date());
  /* من غير KV خالص: بنشوف إشعارات OneSignal نفسها لو اتبعت طقس النهاردة */
  if (kind !== 'test') {
    try {
      const key0 = env.ONESIGNAL_REST_KEY;
      if (key0) {
        const rr = await fetch('https://onesignal.com/api/v1/notifications?app_id=' + APP_ID + '&limit=30', { headers: { authorization: 'Basic ' + key0 } });
        const jj = await rr.json();
        const h0 = (kind === 'night') ? 0 : 6;
        const h1 = (kind === 'night') ? 6 : 12;
        const from = new Date(date + 'T' + String(h0).padStart(2, '0') + ':00:00+02:00').getTime() / 1000;
        const to = new Date(date + 'T' + String(h1).padStart(2, '0') + ':00:00+02:00').getTime() / 1000;
        const done = ((jj && jj.notifications) || []).some(function (n) {
          const h = (n.headings && n.headings.ar) || '';
          const at = Number(n.queued_at || 0);
          return h.indexOf('طقس ') === 0 && at >= from && at < to;
        });
        if (done) return { skipped: 'already sent today' };
      }
    } catch (e) { /* لو فشل التشييك بنبعت — أحسن من إننا نسيب الناس من غير إشعار */ }
  }
  const out = [];
  for (const a of AREAS) {
    const id = a[0], name = a[1], lat = a[2], lon = a[3];
    let o = null;
    try { o = await wxData(lat, lon, date); } catch (e) { o = null; }
    if (!o) { out.push({ id: id, err: 'no data' }); continue; }
    const head = 'طقس ' + name + ' النهاردة';
    const body = wxBody(kind === 'night' ? 'night' : 'morning', o);
    const hour = new Date().toISOString().slice(0, 13).replace(/[-:T]/g, '');
    const topic = 'weather-' + id + '-' + date.replace(/-/g, '') + '-' + hour;
    const res = await sendArea(env, areaTag(id), head, body, topic);
    out.push({ id: id, res: res, body: body });
    await new Promise(function (r) { setTimeout(r, 1200); });   /* فاصل 1.2 ثانية بين المناطق */
  }
  return { kind: kind, areas: out.length, out: out };
}

/* ================== متجر تجريبي (نموذج) — البيانات في الريبو، والتحرير عن طريق الوركر ================== */
const SHOP_ORIGIN = 'https://ezbet-zaki.github.io';
const SHOP_SLUG_OK = /^[a-z0-9][a-z0-9-]{1,30}$/;
const SHOP_MAX_PRODUCTS = 120;
/* بصمة كلمة سر إدارة المحل (salt + sha256) — كلمة السر نفسها في الخزنة بس */
const SHOP_AUTH = { salt: 'a9ec0ada8f563206c798cdd668483f8b', hash: '2fed6bd54debd915ab575c1af359083ad0bef8bba0eca2e908adef70abd2e144' };
const SHOP_REPO = 'ezbet-zaki/ezbet-zaki.github.io';
const SHOP_SEED = {
  name: 'سوبر ماركت النور',
  tagline: 'كل احتياجات البيت في مكان واحد — توصيل لعزبة زكي وشربين',
  currency: 'ج.م',
  updated: '2026-12-30T18:00:00.000Z',
  products: [
    { id: 'p01', name: 'أرز مصري فاخر', price: 34, was: 38, qty: 40, unit: 'كجم', cat: 'بقالة', img: '', avail: true },
    { id: 'p02', name: 'سكر أبيض', price: 30, was: 0, qty: 60, unit: 'كجم', cat: 'بقالة', img: '', avail: true },
    { id: 'p03', name: 'مكرونة إسباجتي', price: 12, was: 0, qty: 85, unit: '٤٠٠ جم', cat: 'بقالة', img: '', avail: true },
    { id: 'p04', name: 'زيت عافية', price: 74, was: 80, qty: 25, unit: 'لتر', cat: 'بقالة', img: '', avail: true },
    { id: 'p05', name: 'شاي العروسة', price: 42, was: 0, qty: 30, unit: '٢٥٠ جم', cat: 'بقالة', img: '', avail: true },
    { id: 'p06', name: 'عدس أصفر', price: 31, was: 0, qty: 22, unit: '٥٠٠ جم', cat: 'بقالة', img: '', avail: true },
    { id: 'p07', name: 'فول مدمس', price: 24, was: 0, qty: 35, unit: '٥٠٠ جم', cat: 'بقالة', img: '', avail: true },
    { id: 'p08', name: 'دقيق فاخر', price: 27, was: 0, qty: 18, unit: 'كجم', cat: 'بقالة', img: '', avail: false },
    { id: 'p09', name: 'مسحوق غسيل أوتوماتيك', price: 35, was: 40, qty: 12, unit: '٤٠٠ جم', cat: 'منظفات', img: '', avail: true },
    { id: 'p10', name: 'صابون تواليت', price: 5, was: 0, qty: 90, unit: 'قطعة', cat: 'منظفات', img: '', avail: true },
    { id: 'p11', name: 'كلور', price: 18, was: 0, qty: 28, unit: 'لتر', cat: 'منظفات', img: '', avail: true },
    { id: 'p12', name: 'سائل أطباق', price: 29, was: 33, qty: 20, unit: 'لتر', cat: 'منظفات', img: '', avail: true },
    { id: 'p13', name: 'مياه معدنية', price: 7, was: 0, qty: 120, unit: '١.٥ لتر', cat: 'مشروبات', img: '', avail: true },
    { id: 'p14', name: 'كولا', price: 25, was: 0, qty: 40, unit: 'لتر', cat: 'مشروبات', img: '', avail: true },
    { id: 'p15', name: 'عصير مانجو', price: 30, was: 34, qty: 15, unit: 'لتر', cat: 'مشروبات', img: '', avail: true },
    { id: 'p16', name: 'شاي بلدي', price: 12, was: 0, qty: 50, unit: 'كيس', cat: 'مشروبات', img: '', avail: true },
    { id: 'p17', name: 'تونة قطع', price: 65, was: 72, qty: 18, unit: '١٤٠ جم', cat: 'معلبات', img: '', avail: true },
    { id: 'p18', name: 'صلصة طماطم', price: 15, was: 0, qty: 44, unit: '٣٢٠ جم', cat: 'معلبات', img: '', avail: true },
    { id: 'p19', name: 'بسلة معلبة', price: 14, was: 0, qty: 26, unit: '٤٠٠ جم', cat: 'معلبات', img: '', avail: true },
    { id: 'p20', name: 'جبنة بيضاء', price: 58, was: 0, qty: 14, unit: '٥٠٠ جم', cat: 'ألبان', img: '', avail: true },
    { id: 'p21', name: 'حليب طويل الأمد', price: 38, was: 42, qty: 30, unit: 'لتر', cat: 'ألبان', img: '', avail: true },
    { id: 'p22', name: 'زبادي طبيعي', price: 20, was: 0, qty: 24, unit: '٤٠٠ جم', cat: 'ألبان', img: '', avail: false },
    { id: 'p23', name: 'بيض بلدي', price: 195, was: 210, qty: 9, unit: '٣٠ بيضة', cat: 'ألبان', img: '', avail: true },
    { id: 'p24', name: 'طماطم', price: 12, was: 0, qty: 35, unit: 'كجم', cat: 'خضار', img: '', avail: true },
    { id: 'p25', name: 'بطاطس', price: 15, was: 0, qty: 50, unit: 'كجم', cat: 'خضار', img: '', avail: true },
    { id: 'p26', name: 'بصل', price: 10, was: 0, qty: 45, unit: 'كجم', cat: 'خضار', img: '', avail: true },
    { id: 'p27', name: 'خيار', price: 14, was: 0, qty: 20, unit: 'كجم', cat: 'خضار', img: '', avail: true },
    { id: 'p28', name: 'بامية', price: 40, was: 0, qty: 8, unit: 'كجم', cat: 'خضار', img: '', avail: false }
  ]
};

function shopCors(extra) {
  return Object.assign({
    'access-control-allow-origin': SHOP_ORIGIN,
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    'cache-control': 'no-store'
  }, extra || {});
}
function shopJson(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: shopCors({ 'content-type': 'application/json; charset=utf-8' }) });
}
async function sha256Hex(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s)));
  return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
}
async function shopAuthed(pass) {
  const h = await sha256Hex(String(SHOP_AUTH.salt) + String(pass || ''));
  return safeEq(h, String(SHOP_AUTH.hash));
}
function shopNum(v) {
  const t = String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }).replace(/[^\d.]/g, '');
  const n = Number(t);
  return isFinite(n) ? n : NaN;
}
function shopCleanList(list) {
  const out = [];
  for (const raw of (list || [])) {
    if (!raw || typeof raw !== 'object') continue;
    const name = String(raw.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!name) continue;
    const price = shopNum(raw.price);
    if (!isFinite(price) || price < 0 || price > 100000) continue;
    let img = String(raw.img || '').trim().slice(0, 300);
    if (img && !/^(https:\/\/|\/|data\/)/.test(img)) img = '';
    let was = shopNum(raw.was);
    if (!isFinite(was) || was <= price || was > 100000) was = 0;
    let qty = shopNum(raw.qty);
    if (!isFinite(qty) || qty < 0) qty = 0;
    qty = Math.floor(qty);
    out.push({
      id: String(raw.id || '').replace(/[^a-z0-9-]/gi, '').slice(0, 24) || ('p' + (out.length + 1)),
      name: name,
      price: Math.round(price * 100) / 100,
      was: Math.round(was * 100) / 100,
      qty: qty,
      unit: String(raw.unit || '').trim().slice(0, 16),
      cat: String(raw.cat || '').trim().slice(0, 20),
      img: img,
      avail: raw.avail === false ? false : true
    });
    if (out.length >= SHOP_MAX_PRODUCTS) break;
  }
  return out;
}
function shopPath(slug) { return 'data/shop-' + slug + '.json'; }
const SHOP_STATUSES = ['جديد', 'تمت الموافقة', 'تم التجهيز', 'في انتظار التسليم', 'تم الاستلام', 'ملغي'];
function shopOrdersPath(slug) { return 'data/shop-' + slug + '-orders.json'; }
function shopDigits(v) {
  return String(v == null ? '' : v)
    .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
    .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
    .replace(/[^0-9]/g, '');
}
function shopNoKey(v) { return shopDigits(v).replace(/^0+/, ''); }
function shopPhoneKey(v) { const d = shopDigits(v); return d.length > 9 ? d.slice(-9) : d; }
async function ghGetJson(env, path) {
  /* القراءة من GitHub API الأول (بيقرا آخر نسخة دايمًا)، ولو فشل نقرا من raw.
     ملاحظة: raw بيتأخر في التحديث، فمينفعش يكون المصدر الأساسي. */
  const token = String(env.GH_TOKEN || '');
  const bust = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  try {
    const r = await fetch('https://api.github.com/repos/' + SHOP_REPO + '/contents/' + path + '?ref=main&_=' + bust, {
      headers: token
        ? { authorization: 'Bearer ' + token, accept: 'application/vnd.github.raw', 'user-agent': 'ezbet-shop', 'cache-control': 'no-cache' }
        : { accept: 'application/vnd.github.raw', 'user-agent': 'ezbet-shop', 'cache-control': 'no-cache' }
    });
    if (r.ok) {
      const txt = await r.text();
      try { return { doc: JSON.parse(txt), sha: '' }; } catch (e) {}
    }
  } catch (e) {}
  try {
    const r0 = await fetch('https://raw.githubusercontent.com/' + SHOP_REPO + '/main/' + path + '?_=' + bust, {
      headers: { 'user-agent': 'ezbet-shop', 'cache-control': 'no-cache' }
    });
    if (r0.ok) {
      const t0 = await r0.text();
      try { return { doc: JSON.parse(t0), sha: '' }; } catch (e) {}
    }
  } catch (e) {}
  return { doc: null, sha: '' };
}

/* إضافة عنصر لقائمة مع تأكيد إنه اتسجل فعلًا (بيمنع ضياع الرسايل) */
async function appendVerified(env, path, listKey, item, message) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const g = await ghGetJson(env, path);
    const doc = (g && g.doc && Array.isArray(g.doc[listKey])) ? g.doc : {};
    if (!Array.isArray(doc[listKey])) doc[listKey] = [];
    if (doc[listKey].some(function (x) { return x && x.id === item.id; })) return doc;
    doc[listKey].push(item);
    try { await ghPutJson(env, path, doc, message); } catch (e) {}
    await new Promise(function (res) { setTimeout(res, 150); });
    const chk = await ghGetJson(env, path);
    const now = (chk && chk.doc && Array.isArray(chk.doc[listKey])) ? chk.doc[listKey] : [];
    if (now.some(function (x) { return x && x.id === item.id; })) return chk.doc;
  }
  const fin = await ghGetJson(env, path);
  return (fin && fin.doc) || { msgs: [] };
}
async function ghPutJson(env, path, doc, message) {
  const token = String(env.GH_TOKEN || '');
  if (!token) throw new Error('GH_TOKEN ناقص');
  const body = { message: message, content: b64utf8(JSON.stringify(doc, null, 1)), branch: 'main' };
  /* الكتابة بتعيد المحاولة لو حصل تعارض (409): بنقرا الـsha من جديد ونكتب تاني */
  let lastErr = '';
  for (let attempt = 0; attempt < 4; attempt++) {
    let sha = '';
    try {
      const g = await fetch('https://api.github.com/repos/' + SHOP_REPO + '/contents/' + path + '?ref=main&_=' + Date.now(), {
        headers: { authorization: 'Bearer ' + token, 'user-agent': 'ezbet-shop', accept: 'application/vnd.github+json', 'cache-control': 'no-cache' }
      });
      if (g.ok) { const gj = await g.json(); sha = gj.sha || ''; }
    } catch (e) {}
    const b = Object.assign({}, body);
    if (sha) b.sha = sha;
    const r = await fetch('https://api.github.com/repos/' + SHOP_REPO + '/contents/' + path, {
      method: 'PUT',
      headers: { authorization: 'Bearer ' + token, 'user-agent': 'ezbet-shop', accept: 'application/vnd.github+json', 'content-type': 'application/json' },
      body: JSON.stringify(b)
    });
    if (r.ok) return true;
    lastErr = 'github ' + r.status;
    if (r.status !== 409 && r.status !== 422) break;
    await new Promise(function (res) { setTimeout(res, 250 + attempt * 350); });
  }
  throw new Error(lastErr || 'github error');
}
async function shortHash(bytes) {
  try {
    const h = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(h)).slice(0, 4).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  } catch (e) { return Date.now().toString(36).slice(-6); }
}
async function ghPutBinary(env, path, b64, message) {
  const token = String(env.GH_TOKEN || '');
  if (!token) throw new Error('GH_TOKEN ناقص');
  let lastErr = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const g = await fetch('https://api.github.com/repos/' + SHOP_REPO + '/contents/' + path + '?ref=main', {
      headers: { authorization: 'Bearer ' + token, 'user-agent': 'ezbet-shop', accept: 'application/vnd.github+json' }
    });
    let sha = '';
    if (g.ok) { const gj = await g.json(); sha = gj.sha || ''; }
    const body = { message: message, content: b64, branch: 'main' };
    if (sha) body.sha = sha;
    const r = await fetch('https://api.github.com/repos/' + SHOP_REPO + '/contents/' + path, {
      method: 'PUT',
      headers: { authorization: 'Bearer ' + token, 'user-agent': 'ezbet-shop', accept: 'application/vnd.github+json', 'content-type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (r.ok) return true;
    lastErr = 'github ' + r.status;
    await new Promise(function (res) { setTimeout(res, 500); });
  }
  throw new Error(lastErr || 'github');
}
async function ghFileOk(env, path) {
  const token = String(env.GH_TOKEN || '');
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const r = await fetch('https://api.github.com/repos/' + SHOP_REPO + '/contents/' + path + '?ref=main', {
        headers: { authorization: 'Bearer ' + token, 'user-agent': 'ezbet-shop', accept: 'application/vnd.github+json' }
      });
      if (r.ok) {
        const j = await r.json();
        if (j && j.sha && Number(j.size || 0) > 0) return true;
      }
    } catch (e) {}
    await new Promise(function (res) { setTimeout(res, 400); });
  }
  return false;
}
async function shopOrdersRead(env, slug) {
  const p = shopOrdersPath(slug);
  const g = await ghGetJson(env, p);
  const doc = g.doc && Array.isArray(g.doc.orders) ? g.doc : { next: 1001, orders: [] };
  if (!doc.next) doc.next = 1001 + doc.orders.length;
  return doc;
}
async function shopOrderCreate(env, slug, body) {
  const shop = await shopRead(env, slug);
  if (!shop) throw new Error('المحل مش موجود');
  const byId = {};
  (shop.products || []).forEach(function (p) { byId[String(p.id)] = p; });
  const items = [];
  let total = 0;
  for (const raw of (body.items || [])) {
    const p = byId[String(raw && raw.id || '')];
    const q = Math.floor(shopNum(raw && raw.qty));
    if (!p || !isFinite(q) || q <= 0) continue;
    if (p.avail === false) throw new Error('المنتج «' + p.name + '» خلص');
    const line = Math.round(p.price * q * 100) / 100;
    total += line;
    items.push({ id: p.id, name: p.name, price: p.price, unit: p.unit || '', qty: q, line: line });
  }
  if (!items.length) throw new Error('السلة فاضية');
  const name = String(body.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const phone = shopDigits(body.phone);
  if (name.length < 3) throw new Error('اكتب اسمك');
  if (body.vid) { try { await statsBind(env, body.vid, name, phone); } catch (e) {} }
  if (phone.length < 9 || phone.length > 13) throw new Error('رقم التليفون مش صحيح');
  const mode = body.mode === 'delivery' ? 'delivery' : 'pickup';
  const address = String(body.address || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  if (mode === 'delivery' && address.length < 6) throw new Error('اكتب عنوان التوصيل');
  const doc = await shopOrdersRead(env, slug);
  const no = String(doc.next || 1001);
  doc.next = Number(no) + 1;
  const order = {
    no: no,
    at: new Date().toISOString(),
    status: SHOP_STATUSES[0],
    msgs: [],
    name: name,
    phone: phone,
    mode: mode,
    address: mode === 'delivery' ? address : '',
    pay: 'نقدي عند الاستلام',
    items: items,
    total: Math.round(total * 100) / 100
  };
  doc.orders.unshift(order);
  if (doc.orders.length > 300) doc.orders = doc.orders.slice(0, 300);
  await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: طلب جديد رقم ' + no);
  return order;
}
async function shopOrderTrack(env, slug, no, phone) {
  const doc = await shopOrdersRead(env, slug);
  if (no) {
    const key = shopNoKey(no);
    const o = doc.orders.find(function (x) { return shopNoKey(x.no) === key; });
    return o ? [o] : [];
  }
  const pk = shopPhoneKey(phone);
  if (!pk || pk.length < 9) return [];
  return doc.orders.filter(function (x) { return shopPhoneKey(x.phone) === pk; }).slice(0, 10);
}

function b64utf8(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function shopStatePath(slug) { return 'data/shop-' + slug + '-state.json'; }
async function shopStateRead(env, slug) {
  try { const g = await ghGetJson(env, shopStatePath(slug)); return (g && g.doc) || {}; } catch (e) { return {}; }
}
async function shopStateWrite(env, slug, st) { return ghPutJson(env, shopStatePath(slug), st, 'متجر: حالة المحل ' + slug); }
/* ===== الشكاوى (للإدارة بس — مش لصاحب المحل) ===== */
function cmpPath() { return 'data/complaints.json'; }
async function cmpRead(env) {
  try { const g = await ghGetJson(env, cmpPath()); if (g && g.doc && Array.isArray(g.doc.items)) return g.doc; } catch (e) {}
  return { items: [] };
}
/* ===== رسائل الزوار (صفحة تواصل) ===== */
function vmsgPath() { return 'data/visitor-msgs.json'; }
async function vmsgRead(env) {
  try {
    const g = await ghGetJson(env, vmsgPath());
    if (g && g.doc && Array.isArray(g.doc.msgs)) return g.doc;
  } catch (e) {}
  return { msgs: [], adminSeenAt: '' };
}
async function vmsgWrite(env, doc) { return ghPutJson(env, vmsgPath(), doc, 'رسائل الزوار'); }
function vmsgId() { return 'vm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function shopChatPath(slug) { return 'data/shop-' + slug + '-chat.json'; }
async function shopChatRead(env, slug) {
  try {
    const g = await ghGetJson(env, shopChatPath(slug));
    if (g && g.doc && Array.isArray(g.doc.msgs)) return { msgs: g.doc.msgs, adminSeenAt: g.doc.adminSeenAt || '', shopSeenAt: g.doc.shopSeenAt || '' };
  } catch (e) {}
  return { msgs: [], adminSeenAt: '', shopSeenAt: '' };
}
async function shopChatWrite(env, slug, doc) { return ghPutJson(env, shopChatPath(slug), doc, 'متجر: دردشة الدعم ' + slug); }
function shopRatingSummary(orders) {
  const rs = (orders || []).map(function (o) { return Number(o && o.rating); }).filter(function (n) { return n >= 1 && n <= 5; });
  if (!rs.length) return { avg: 0, count: 0 };
  const sum = rs.reduce(function (a, b) { return a + b; }, 0);
  return { avg: Math.round((sum / rs.length) * 10) / 10, count: rs.length };
}
async function shopRead(env, slug) {
  const token = String((env && env.GH_TOKEN) || '');
  if (token) {
    try {
      const r = await fetch('https://api.github.com/repos/' + SHOP_REPO + '/contents/' + shopPath(slug) + '?ref=main&t=' + Date.now(), {
        headers: { authorization: 'Bearer ' + token, accept: 'application/vnd.github.raw', 'user-agent': 'ezbet-shop' }
      });
      if (r.ok) {
        const j = await r.json();
        if (j && Array.isArray(j.products)) { const st = await shopStateRead(env, slug); j.paused = !!(st && st.paused === true); j.pausedBy = (st && st.pausedBy) || ''; j.deleted = !!(st && st.deleted === true); j.off = !!(st && st.off === true); return j; }
      }
    } catch (e) {}
  }
  try {
    const r2 = await fetch('https://raw.githubusercontent.com/' + SHOP_REPO + '/main/' + shopPath(slug) + '?t=' + Date.now(), { headers: { 'user-agent': 'ezbet-shop/1.0' } });
    if (r2.ok) {
      const j2 = await r2.json();
      if (j2 && Array.isArray(j2.products)) { const st2 = await shopStateRead(env, slug); j2.paused = !!(st2 && st2.paused === true); j2.pausedBy = (st2 && st2.pausedBy) || ''; j2.deleted = !!(st2 && st2.deleted === true); j2.off = !!(st2 && st2.off === true); return j2; }
    }
  } catch (e) {}
  return slug === 'demo' ? SHOP_SEED : null;
}
async function shopWrite(env, slug, doc) {
  const token = String(env.GH_TOKEN || '');
  if (!token) throw new Error('GH_TOKEN ناقص');
  const path = shopPath(slug);
  let sha = '';
  const g = await fetch('https://api.github.com/repos/' + SHOP_REPO + '/contents/' + path + '?ref=main', {
    headers: { authorization: 'Bearer ' + token, 'user-agent': 'ezbet-shop', accept: 'application/vnd.github+json' }
  });
  if (g.ok) { const gj = await g.json(); sha = gj.sha || ''; }
  const body = { message: 'متجر: تحديث منتجات ' + slug, content: b64utf8(JSON.stringify(doc, null, 1)), branch: 'main' };
  if (sha) body.sha = sha;
  const r = await fetch('https://api.github.com/repos/' + SHOP_REPO + '/contents/' + path, {
    method: 'PUT',
    headers: { authorization: 'Bearer ' + token, 'user-agent': 'ezbet-shop', accept: 'application/vnd.github+json', 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error('github ' + r.status + ' ' + (await r.text()).slice(0, 120));
  return true;
}

/* ===== سجل النشاط: مين عمل إيه وامتى ===== */
function shopLogPath(slug) { return 'data/shop-' + slug + '-log.json'; }
async function shopLogAppend(env, slug, who, act, detail) {
  try {
    const got = await ghGetJson(env, shopLogPath(slug));
    let doc = got && got.doc;
    if (!doc || !Array.isArray(doc.entries)) doc = { entries: [] };
    doc.entries.unshift({ at: new Date().toISOString(), who: String(who || ''), act: String(act || ''), detail: String(detail || '').slice(0, 180) });
    doc.entries = doc.entries.slice(0, 300);
    await ghPutJson(env, shopLogPath(slug), doc, 'متجر: سجل ' + slug);
    return true;
  } catch (e) { return false; }
}


/* ===== باسورد إدارة لكل محل (متشفر في الريبو، المفتاح جوّه الوركر) ===== */
function shopAuthPath(slug) { return 'data/shop-' + slug + '-auth.json'; }
async function shopKey(env) {
  const base = String(env.ADMIN_PASS || '') + '|ezbet-shop-key|v1';
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(base));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function shopPassSeal(env, pass) {
  const key = await shopKey(env);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(String(pass)));
  return { iv: bytesToB64(iv), enc: bytesToB64(new Uint8Array(ct)) };
}
async function shopPassOpen(env, ivB64, encB64) {
  const key = await shopKey(env);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(ivB64) }, key, b64ToBytes(encB64));
  return new TextDecoder().decode(pt);
}
function shopRandPass(n) {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const b = crypto.getRandomValues(new Uint8Array(n || 10));
  let out = '';
  for (let i = 0; i < (n || 10); i++) out += chars.charAt(b[i] % chars.length);
  return out;
}
/* كود استرجاع المحل: ٨ حروف/أرقام كبيرة بشكل XXXX-XXXX */
function shopRandCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const b = crypto.getRandomValues(new Uint8Array(8));
  let out = '';
  for (let i = 0; i < 8; i++) out += chars.charAt(b[i] % chars.length);
  return out.slice(0, 4) + '-' + out.slice(4);
}
async function shopAuthRead(env, slug) {
  try { const r = await ghGetJson(env, shopAuthPath(slug)); return (r && r.doc) || null; } catch (e) { return null; }
}
async function shopAuthSet(env, slug, pass) {
  const salt = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(8)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  const hash = await sha256Hex(salt + String(pass));
  const sealed = await shopPassSeal(env, pass);
  const doc = { salt: salt, hash: hash, iv: sealed.iv, enc: sealed.enc, updated: new Date().toISOString() };
  await ghPutJson(env, shopAuthPath(slug), doc, 'متجر: باسورد إدارة ' + slug);
  return doc;
}
async function shopAuthedSlug(env, slug, pass) {
  const doc = await shopAuthRead(env, slug);
  if (doc && doc.hash) {
    const h = await sha256Hex(String(doc.salt || '') + String(pass || ''));
    return safeEq(h, String(doc.hash));
  }
  return await shopAuthed(pass);
}
async function shopAuthInfo(env, slug) {
  const doc = await shopAuthRead(env, slug);
  if (!doc) return { password: '', passwordAt: '', source: 'default' };
  let pw = '';
  try { if (doc.enc) pw = await shopPassOpen(env, doc.iv, doc.enc); } catch (e) { pw = ''; }
  return { password: pw, passwordAt: doc.updated || '', source: doc.hash ? 'own' : 'default' };
}

/* ===== لوحة المالك: كل المحلات والمنتجات والطلبات والسجل ===== */
function ownerCors(extra) {
  return Object.assign({
    'access-control-allow-origin': SHOP_ORIGIN,
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type,x-admin-pass',
    'access-control-max-age': '86400',
    'cache-control': 'no-store'
  }, extra || {});
}
function ownerJson(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: ownerCors({ 'content-type': 'application/json; charset=utf-8' }) });
}
async function ownerShopsList(env) {
  const token = String(env.GH_TOKEN || '');
  if (!token) throw new Error('GH_TOKEN ناقص');
  const r = await fetch('https://api.github.com/repos/' + SHOP_REPO + '/contents/data?ref=main&t=' + Date.now(), {
    headers: { authorization: 'Bearer ' + token, 'user-agent': 'ezbet-shop', accept: 'application/vnd.github+json' }
  });
  if (!r.ok) throw new Error('github ' + r.status);
  const items = await r.json();
  const slugs = [];
  (items || []).forEach(function (it) {
    const nm = String(it.name || '');
    if (/(orders|log|auth|state|chat)\.json$/.test(nm)) return;
    const m = /^shop-([a-z0-9][a-z0-9-]{1,30})\.json$/.exec(nm);
    if (m && slugs.indexOf(m[1]) < 0) slugs.push(m[1]);
  });
    const out = [];
    for (const slug of slugs) {
      const shop = await shopRead(env, slug).catch(function () { return null; });
      if (shop && shop.deleted) continue;
    let ord = { orders: [], next: 1001 };
    try { ord = await shopOrdersRead(env, slug); } catch (e) {}
    const auth = await shopAuthInfo(env, slug);
    let log = null;
    try { const lg = await ghGetJson(env, shopLogPath(slug)); log = lg && lg.doc; } catch (e) {}
    let chat = { msgs: [], adminSeenAt: '', shopSeenAt: '' };
    try { chat = await shopChatRead(env, slug); } catch (e) {}
    out.push({
      slug: slug,
      name: (shop && shop.name) || slug,
      kind: (shop && shop.kind) || '',
      paused: !!(shop && shop.paused),
      deleted: !!(shop && shop.deleted),
      off: !!(shop && shop.off),
      tagline: (shop && shop.tagline) || '',
      logo: (shop && shop.logo) || '',
      updated: (shop && shop.updated) || '',
      products: (shop && shop.products) || [],
      chat: chat.msgs,
      chatUnread: chat.msgs.filter(function (m) { return m.who === 'shop' && String(m.at) > String(chat.adminSeenAt || ''); }).length,
      orders: (ord && ord.orders) || [],
      next: (ord && ord.next) || 1001,
      password: auth.password,
      passwordAt: auth.passwordAt,
      passwordSource: auth.source,
      log: (log && log.entries) || []
    });
  }
  out.sort(function (a, b) { return String(b.updated).localeCompare(String(a.updated)); });
  return out;
}
async function ownerAct(env, body) {
  const slug = String(body.slug || '');
  const act = String(body.act || '');
  /* استرجاع محل بالكود: الكود بيرجعنا للمحل، فمش محتاجين slug */
  if (act === 'shop-restore') {
    const code = String(body.code || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (code.length < 6) throw new Error('الكود غلط أو ناقص.');
    let idx = { codes: {} };
    try { const g = await ghGetJson(env, 'data/restore-codes.json'); if (g && g.doc && g.doc.codes) idx = g.doc; } catch (e) {}
    const pretty = code.slice(0, 4) + '-' + code.slice(4);
    const found = (idx.codes && (idx.codes[code] || idx.codes[pretty])) || '';
    if (!found) throw new Error('مفيش محل بالكود ده.');
    const st = await shopStateRead(env, found);
    const next = Object.assign({}, st);
    delete next.deleted;
    delete next.deletedAt;
    delete next.delCode;
    await shopStateWrite(env, found, next);
    if (idx.codes) { delete idx.codes[code]; delete idx.codes[pretty]; }
    try { await ghPutJson(env, 'data/restore-codes.json', idx, 'متجر: استرجاع ' + found); } catch (e) {}
    const sh = await shopRead(env, found).catch(function () { return null; });
    await shopLogAppend(env, found, 'owner', 'استرجاع المحل بالكود', (sh && sh.name) || found);
    return { restored: found, name: (sh && sh.name) || found };
  }
  if (!SHOP_SLUG_OK.test(slug)) throw new Error('معرّف المحل غلط.');
  if (act === 'shop-create') {
    const cur = await shopRead(env, slug);
    if (cur) throw new Error('فيه محل بالمعرّف ده بالفعل.');
    const kind = String(body.kind || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (kind.length < 2) throw new Error('اختار نوع المحل.');
    const doc = {
      name: String(body.name || slug).slice(0, 60),
      kind: kind,
      tagline: String(body.tagline || '').slice(0, 90),
      logo: '', currency: 'ج.م', updated: new Date().toISOString(),
      products: shopCleanList(body.products || [])
    };
    await shopWrite(env, slug, doc);
    await ghPutJson(env, shopOrdersPath(slug), { next: 1001, orders: [] }, 'متجر: طلبات محل جديد ' + slug);
    const pw = shopRandPass(10);
    await shopAuthSet(env, slug, pw);
    await shopLogAppend(env, slug, 'owner', 'إنشاء محل', doc.name);
    return { created: slug, password: pw };
  }
  const shop = await shopRead(env, slug);
  if (!shop) throw new Error('المحل مش موجود.');
  shop.products = shopCleanList(shop.products || []);

  if (act === 'shop-save') {
    if (body.name != null) shop.name = String(body.name).slice(0, 60);
    if (body.kind != null) shop.kind = String(body.kind).replace(/\s+/g, ' ').trim().slice(0, 40);
    if (body.tagline != null) shop.tagline = String(body.tagline).slice(0, 90);
    if (body.logo != null) shop.logo = String(body.logo).slice(0, 300);
    if (body.phone != null) shop.phone = String(body.phone).replace(/[^0-9+ ]/g, '').trim().slice(0, 24);
    shop.currency = shop.currency || 'ج.م';
    shop.updated = new Date().toISOString();
    await shopWrite(env, slug, shop);
    await shopLogAppend(env, slug, 'owner', 'تعديل بيانات المحل', shop.name);
    return { shop: { name: shop.name, tagline: shop.tagline, logo: shop.logo } };
  }
  if (act === 'shop-delete') {
    const st = await shopStateRead(env, slug);
    const code = shopRandCode();
    const next = Object.assign({}, st, { deleted: true, delCode: code, deletedAt: new Date().toISOString() });
    await shopStateWrite(env, slug, next);
    let idx = { codes: {} };
    try { const g = await ghGetJson(env, 'data/restore-codes.json'); if (g && g.doc && g.doc.codes) idx = g.doc; } catch (e) {}
    idx.codes = idx.codes || {};
    idx.codes[code] = slug;
    try { await ghPutJson(env, 'data/restore-codes.json', idx, 'متجر: كود استرجاع ' + slug); } catch (e) {}
    await shopLogAppend(env, slug, 'owner', 'حذف المتجر', (shop && shop.name) || slug);
    return { deleted: true, code: code, name: (shop && shop.name) || slug };
  }
  if (act === 'shop-off') {
    const on = !!body.off;
    const st0 = await shopStateRead(env, slug);
    await shopStateWrite(env, slug, Object.assign({}, st0, { off: on, offAt: new Date().toISOString() }));
    await shopLogAppend(env, slug, 'owner', on ? 'إيقاف المحل بالكامل' : 'تشغيل المحل', (shop && shop.name) || slug);
    return { off: on };
  }
  if (act === 'shop-pause') {
    const on = !!body.paused;
    const st0 = await shopStateRead(env, slug);
    const next = Object.assign({}, st0, { paused: on, pausedBy: on ? 'admin' : '', at: new Date().toISOString() });
    await shopStateWrite(env, slug, next);
    await shopLogAppend(env, slug, 'owner', on ? 'الإدارة وقفت صفحة العرض' : 'الإدارة شغّلت صفحة العرض', (shop && shop.name) || slug);
    return { paused: on, pausedBy: next.pausedBy };
  }
  if (act === 'complaint-reply') {
    const id = String(body.id || '');
    const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 800);
    if (text.length < 2) throw new Error('اكتب الرد الأول.');
    const doc = await cmpRead(env);
    const it = doc.items.filter(function (x) { return x.id === id; })[0];
    if (!it) throw new Error('مفيش شكوى بالرقم ده.');
    it.replies = it.replies || [];
    it.replies.push({ at: new Date().toISOString(), text: text });
    await ghPutJson(env, cmpPath(), doc, 'شكوى: رد الإدارة');
    return { item: it };
  }
  if (act === 'send-notice') {
    const title = String(body.title || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (title.length < 3) throw new Error('اكتب عنوان الإشعار.');
    if (text.length < 3) throw new Error('اكتب نص الإشعار.');
    const key = env.ONESIGNAL_REST_KEY;
    if (!key) throw new Error('مفتاح الإشعارات مش متظبط.');
    const prev = await ghGetJson(env, 'data/notices.json').catch(function () { return null; });
    const items = (prev && prev.doc && Array.isArray(prev.doc.items)) ? prev.doc.items : [];
    const dup = items.filter(function (x) {
      return x && x.title === title && (Date.now() - new Date(x.at).getTime()) < 120000;
    })[0];
    if (dup) throw new Error('الإشعار ده اتبعت حالًا — مش هيتبعت مرتين.');
    const nid = 'nt' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const payload = {
      app_id: APP_ID,
      headings: { ar: title, en: title },
      contents: { ar: text, en: text },
      chrome_web_icon: iconFor('news'),
      web_push_topic: 'notice-' + nid,
      included_segments: ['All'],
      url: SITE,
      ttl: 86400
    };
    const r = await fetch('https://api.onesignal.com/notifications?c=web', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
      body: JSON.stringify(payload)
    });
    const txt = await r.text();
    let j = {};
    try { j = JSON.parse(txt); } catch (e) { j = {}; }
    const errTxt = String(txt || '');
    if (/not subscribed/i.test(errTxt)) return { id: '', recipients: 0, empty: true };
    if (!r.ok || (j.errors && j.errors.length)) throw new Error('الإرسال فشل: ' + errTxt.slice(0, 140));
    /* عدد المشتركين الحقيقي من OneSignal (حقل recipients بيرجع ٠ في الرد الفوري) */
    let audience = Number(j.recipients || 0);
    try {
      const ar = await fetch('https://onesignal.com/api/v1/players?app_id=' + APP_ID + '&limit=1', { headers: { authorization: 'Basic ' + key } });
      const aj = await ar.json();
      const tot = Number(aj.total_count || 0);
      if (tot > 0) audience = tot;
    } catch (e) {}
    const item = { id: nid, at: new Date().toISOString(), title: title, text: text, recipients: audience, oid: j.id || '' };
    await appendVerified(env, 'data/notices.json', 'items', item, 'إشعار: ' + title.slice(0, 30));
    return { id: nid, recipients: audience, audience: audience };
  }
  if (act === 'vmsg-seen') {
    const doc = await vmsgRead(env);
    doc.adminSeenAt = new Date().toISOString();
    await vmsgWrite(env, doc);
    return { seen: true };
  }
  if (act === 'vmsg-reply') {
    const id = String(body.id || '');
    const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 800);
    if (text.length < 2) throw new Error('اكتب الرد الأول.');
    const doc = await vmsgRead(env);
    const m = doc.msgs.filter(function (x) { return x.id === id; })[0];
    if (!m) throw new Error('مفيش رسالة بالرقم ده.');
    m.replies = m.replies || [];
    m.replies.push({ at: new Date().toISOString(), text: text });
    await vmsgWrite(env, doc);
    return { msg: m };
  }
  if (act === 'chat-read') {
    const chat = await shopChatRead(env, slug);
    chat.adminSeenAt = new Date().toISOString();
    await shopChatWrite(env, slug, chat);
    return { msgs: chat.msgs };
  }
  if (act === 'chat-send') {
    /* قاعدة ٣٠ ديسمبر: الرد اليدوي من زياد مسموح لأي محل، موقوف أو شغال.
       المنع بيتطبق على الردود الآلية بس. */
    const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 800);
    if (text.length < 2) throw new Error('اكتب رسالتك الأول.');
    const item = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), who: 'admin', text: text };
    const doc2 = await appendVerified(env, shopChatPath(slug), 'msgs', item, 'متجر: رد الإدارة ' + slug);
    await shopLogAppend(env, slug, 'owner', 'رسالة للإدارة', text.slice(0, 60));
    return { msgs: doc2.msgs };
  }
  if (act === 'type-add') {
    const t = String(body.type || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (t.length < 2) throw new Error('اكتب اسم النوع.');
    let doc = { types: [] };
    try { const g = await ghGetJson(env, 'data/kinds.json'); if (g && g.doc && g.doc.types) doc = g.doc; } catch (e) {}
    if (doc.types.indexOf(t) === -1) doc.types.push(t);
    await ghPutJson(env, 'data/kinds.json', doc, 'متجر: نوع محل جديد ' + t);
    return { types: doc.types };
  }
  if (act === 'product-save') {
    const raw = body.product || {};
    const clean = shopCleanList([raw])[0];
    if (!clean) throw new Error('بيانات المنتج ناقصة.');
    const id = String(raw.id || '');
    const i = shop.products.findIndex(function (p) { return String(p.id) === id; });
    if (i >= 0) { clean.id = shop.products[i].id; shop.products[i] = clean; }
    else { clean.id = 'p' + Date.now().toString(36); shop.products.unshift(clean); }
    shop.updated = new Date().toISOString();
    await shopWrite(env, slug, shop);
    await shopLogAppend(env, slug, 'owner', (i >= 0 ? 'تعديل منتج' : 'إضافة منتج'), clean.name + ' — ' + clean.price + ' ج.م');
    return { product: clean, edited: i >= 0 };
  }
  if (act === 'product-delete') {
    const id = String(body.id || '');
    const before = shop.products.length;
    const gone = shop.products.filter(function (p) { return String(p.id) === id; })[0];
    shop.products = shop.products.filter(function (p) { return String(p.id) !== id; });
    if (shop.products.length === before) throw new Error('المنتج مش موجود.');
    shop.updated = new Date().toISOString();
    await shopWrite(env, slug, shop);
    await shopLogAppend(env, slug, 'owner', 'مسح منتج', (gone && gone.name) || id);
    return { deleted: id };
  }
  if (act === 'order-msg') {
    const text = String(body.text || '').trim().slice(0, 300);
    if (!text) throw new Error('الرسالة فاضية.');
    const doc = await shopOrdersRead(env, slug);
    const key = shopDigits(body.no);
    const o = doc.orders.find(function (x) { return shopDigits(x.no) === key; });
    if (!o) throw new Error('مفيش طلب بالرقم ده.');
    o.msgs = o.msgs || [];
    o.msgs.push({ at: new Date().toISOString(), who: 'owner', text: text });
    await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: رسالة المالك على طلب ' + key);
    await shopLogAppend(env, slug, 'owner', 'رسالة على طلب', 'طلب ' + key);
    return { order: o };
  }
  if (act === 'shop-pass') {
    const pw = String(body.password || '').trim();
    if (pw.length < 6) throw new Error('الباسورد قصير — ٦ حروف على الأقل.');
    await shopAuthSet(env, slug, pw);
    await shopLogAppend(env, slug, 'owner', 'تغيير باسورد إدارة المحل', '');
    return { password: pw };
  }
  if (act === 'order-msg') {
    const text = String(body.text || '').trim().slice(0, 300);
    if (!text) throw new Error('الرسالة فاضية.');
    const doc = await shopOrdersRead(env, slug);
    const key = shopDigits(body.no);
    const o = doc.orders.find(function (x) { return shopDigits(x.no) === key; });
    if (!o) throw new Error('مفيش طلب بالرقم ده.');
    o.msgs = o.msgs || [];
    o.msgs.push({ at: new Date().toISOString(), who: 'owner', text: text });
    await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: رسالة المالك على طلب ' + key);
    await shopLogAppend(env, slug, 'owner', 'رسالة على طلب', 'طلب ' + key);
    return { order: o };
  }
  if (act === 'order-status') {
    const st = String(body.status || '');
    if (SHOP_STATUSES.indexOf(st) < 0) throw new Error('حالة غير معروفة.');
    const doc = await shopOrdersRead(env, slug);
    const key = shopDigits(body.no);
    const o = doc.orders.find(function (x) { return shopDigits(x.no) === key; });
    if (!o) throw new Error('مفيش طلب بالرقم ده.');
    if (st === 'ملغي') {
      const reason = String(body.reason || '').replace(/\s+/g, ' ').trim().slice(0, 200);
      if (reason.length >= 3) o.cancelReason = reason;
      else o.cancelReason = 'إلغاء من إدارة الموقع.';
      o.cancelledBy = 'owner';
      o.cancelledAt = new Date().toISOString();
    }
    o.status = st; o.statusAt = new Date().toISOString();
    await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: طلب ' + key + ' → ' + st);
    await shopLogAppend(env, slug, 'owner', 'تغيير حالة طلب', 'طلب ' + key + ' → ' + st + (o.cancelReason ? ' — السبب: ' + o.cancelReason : ''));
    return { order: o };
  }
  if (act === 'order-delete') {
    const doc = await shopOrdersRead(env, slug);
    const key = shopDigits(body.no);
    const before = doc.orders.length;
    const o = doc.orders.filter(function (x) { return shopDigits(x.no) === key; })[0];
    doc.orders = doc.orders.filter(function (x) { return shopDigits(x.no) !== key; });
    if (doc.orders.length === before) throw new Error('مفيش طلب بالرقم ده.');
    await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: مسح طلب ' + key);
    await shopLogAppend(env, slug, 'owner', 'مسح طلب', 'طلب ' + key + ' — ' + ((o && o.name) || ''));
    return { deleted: key };
  }
  throw new Error('إجراء مش معروف.');
}
async function ownerHandle(req, env, u) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: ownerCors() });
  const given = req.headers.get('x-admin-pass') || '';
  if (!env.ADMIN_PASS) return ownerJson({ ok: false, error: 'السيرفر مش متظبط.' }, 503);
  if (!safeEq(given, env.ADMIN_PASS)) return ownerJson({ ok: false, error: 'كلمة السر غلط.' }, 401);
  const part = u.pathname.split('/').filter(Boolean)[1] || '';
  try {
    if (part === 'shops') {
      let types = ['سوبر ماركت','محل تجاري','صيدلية','مهنة حرة (عيادة، مكتب، خدمة)','ورشة','أدوات صحية','كهربائيات','أي محل تاني'];
      try { const g = await ghGetJson(env, 'data/kinds.json'); if (g && g.doc && Array.isArray(g.doc.types) && g.doc.types.length) types = g.doc.types; } catch (e) {}
      return ownerJson({ ok: true, shops: await ownerShopsList(env), statuses: SHOP_STATUSES, types: types });
    }
    if (part === 'dbg') {
      const st = await shopStateRead(env, 'demo');
      const sh = await shopRead(env, 'demo').catch(function () { return null; });
      return ownerJson({ ok: true, ver: VER, state: st, shopPaused: !!(sh && sh.paused), updated: sh && sh.updated, prods: sh && sh.products ? sh.products.length : 0 });
    }
    if (part === 'audience') {
      const key = env.ONESIGNAL_REST_KEY;
      if (!key) return ownerJson({ ok: false, error: 'مفتاح الإشعارات مش متظبط.' });
      try {
        const r = await fetch('https://onesignal.com/api/v1/players?app_id=' + APP_ID + '&limit=1', { headers: { authorization: 'Basic ' + key } });
        const j = await r.json().catch(function () { return {}; });
        return ownerJson({ ok: true, total: Number(j.total_count || 0), raw: { offset: j.offset, limit: j.limit } });
      } catch (e) {
        return ownerJson({ ok: false, error: 'مش قادر أجيب العدد.' });
      }
    }
    if (part === 'complaints') {
      const doc = await cmpRead(env);
      return ownerJson({ ok: true, items: doc.items.slice().reverse() });
    }
    if (part === 'notices') {
      const g = await ghGetJson(env, 'data/notices.json').catch(function () { return null; });
      const items = (g && g.doc && Array.isArray(g.doc.items)) ? g.doc.items.slice().reverse() : [];
      return ownerJson({ ok: true, items: items });
    }
    if (part === 'msgs') {
      const doc = await vmsgRead(env);
      const unread = doc.msgs.filter(function (m) { return String(m.at) > String(doc.adminSeenAt || ''); }).length;
      return ownerJson({ ok: true, msgs: doc.msgs.slice().reverse(), unread: unread });
    }
    if (part === 'act' && req.method === 'POST') {
      let body = null;
      try { body = await req.json(); } catch (e) { body = null; }
      if (!body) return ownerJson({ ok: false, error: 'الطلب مش JSON سليم.' }, 400);
      const out = await ownerAct(env, body);
      return ownerJson(Object.assign({ ok: true }, out));
    }
    return ownerJson({ ok: false, error: 'مسار مش معروف.' }, 404);
  } catch (e) {
    return ownerJson({ ok: false, error: String(e.message || e) }, 400);
  }
}


/* ===== إحصائيات الزوار (زائر مجهول = جهاز واحد) ===== */
const STATS_PATH = 'data/visitors.json';
let STATS_BUF = [];
let STATS_LAST = 0;
let STATS_BUSY = false;

function statsDevice(ua) {
  const u = String(ua || '');
  const mob = /iPhone|Android.*Mobile|Windows Phone|iPad|Tablet/i.test(u);
  let os = 'غير معروف';
  if (/iPhone|iPad|iPod/i.test(u)) os = 'آيفون / آيباد';
  else if (/Android/i.test(u)) os = 'أندرويد';
  else if (/Windows/i.test(u)) os = 'ويندوز';
  else if (/Mac OS X/i.test(u)) os = 'ماك';
  else if (/Linux/i.test(u)) os = 'لينكس';
  let br = 'غير معروف';
  if (/Edg\//i.test(u)) br = 'إيدج';
  else if (/OPR\//i.test(u)) br = 'أوبرا';
  else if (/Chrome\//i.test(u)) br = 'كروم';
  else if (/Firefox\//i.test(u)) br = 'فايرفوكس';
  else if (/Safari\//i.test(u)) br = 'سفاري';
  return { kind: mob ? 'موبايل / تابلت' : 'كمبيوتر', os: os, browser: br };
}
function statsRef(r) {
  const v = String(r || '');
  if (!v) return 'مباشر';
  if (/facebook|fb\.|messenger/i.test(v)) return 'فيسبوك';
  if (/google|bing|yahoo|duckduckgo/i.test(v)) return 'جوجل';
  if (/whatsapp|wa\.me/i.test(v)) return 'واتساب';
  if (/instagram/i.test(v)) return 'إنستجرام';
  if (/t\.co|twitter|x\.com/i.test(v)) return 'تويتر';
  if (v.indexOf('ezbet-zaki.github.io') > -1) return 'داخل الموقع';
  return 'مواقع تانية';
}
async function statsLoad(env) {
  try {
    const g = await ghGetJson(env, STATS_PATH);
    const d = g && g.doc;
    if (d && d.vids) return d;
  } catch (e) {}
  return { vids: {}, days: {}, updated: '' };
}
function statsApply(doc, hit) {
  const vid = String(hit.vid || '').slice(0, 24);
  if (!vid) return;
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const hour = String(now.getUTCHours() + 2).padStart(2, '0'); // القاهرة +2
  const v = doc.vids[vid] || { first: now.toISOString(), hits: 0, pages: {}, days: {}, name: '', phone: '', country: '', device: '', browser: '', ref: '' };
  v.hits = (v.hits || 0) + 1;
  v.last = now.toISOString();
  const pg = String(hit.p || '/').slice(0, 80);
  v.pages[pg] = (v.pages[pg] || 0) + 1;
  v.days[day] = (v.days[day] || 0) + 1;
  if (hit.n) v.name = String(hit.n).slice(0, 40);
  if (hit.ph) v.phone = String(hit.ph).slice(0, 20);
  if (hit.c) v.country = String(hit.c).slice(0, 40);
  if (hit.d) v.device = String(hit.d).slice(0, 20);
  if (hit.b) v.browser = String(hit.b).slice(0, 20);
  if (hit.r) v.ref = String(hit.r).slice(0, 20);
  v.lastPage = pg;
  doc.vids[vid] = v;
  const dd = doc.days[day] || { hits: 0, vids: {} };
  dd.hits = (dd.hits || 0) + 1;
  dd.vids[vid] = (dd.vids[vid] || 0) + 1;
  doc.days[day] = dd;
  doc.updated = now.toISOString();
  return doc;
}

async function statsBind(env, vid, name, phone) {
  const v = String(vid || '').slice(0, 24);
  if (!v) return;
  try {
    const doc = await statsLoad(env);
    const cur = doc.vids[v] || { first: new Date().toISOString(), hits: 0, pages: {}, days: {} };
    if (name) cur.name = String(name).slice(0, 40);
    if (phone) cur.phone = String(phone).slice(0, 20);
    cur.bound = new Date().toISOString();
    doc.vids[v] = cur;
    await ghPutJson(env, STATS_PATH, doc, 'ربط زائر بطلب');
  } catch (e) {}
}
async function statsFlush(env) {
  if (STATS_BUSY) return;
  STATS_BUSY = true;
  while (STATS_BUF.length) {
  const batch = STATS_BUF.splice(0, STATS_BUF.length);
  try {
    const doc = await statsLoad(env);
    batch.forEach(function (h) { statsApply(doc, h); });
    const keys = Object.keys(doc.days || {}).sort();
    while (keys.length > 60) { delete doc.days[keys.shift()]; }
    await ghPutJson(env, STATS_PATH, doc, 'إحصاء زوار');
    STATS_LAST = Date.now();
  } catch (e) {
    STATS_BUF = batch.concat(STATS_BUF);
    break;
  }
  }
  STATS_BUSY = false;
}
async function statsHit(req, env) {
  let body = null;
  try { body = await req.json(); } catch (e) { body = null; }
  if (!body || !body.vid) return new Response('', { status: 204, headers: shopCors() });
  const ua = req.headers.get('user-agent') || '';
  const dev = statsDevice(ua);
  STATS_BUF.push({
    vid: body.vid, p: body.p, n: body.n, ph: body.ph || '',
    c: (req.cf && req.cf.country) ? req.cf.country : '',
    d: dev.kind + ' — ' + dev.os, b: dev.browser, r: statsRef(body.r)
  });
  try { await statsFlush(env); } catch (e) {}
  return new Response('', { status: 204, headers: shopCors() });
}
function statsSummary(doc) {
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const days7 = Object.keys(doc.days || {}).sort().slice(-7);
  const days30 = Object.keys(doc.days || {}).sort().slice(-30);
  const sum = function (ks) { let h = 0; const set = {}; ks.forEach(function (k) { const d = doc.days[k]; if (!d) return; h += d.hits || 0; Object.keys(d.vids || {}).forEach(function (v) { set[v] = 1; }); }); return { hits: h, uniq: Object.keys(set).length }; };
  const vids = doc.vids || {};
  const all = Object.keys(vids).map(function (k) { return Object.assign({ vid: k }, vids[k]); });
  const pages = {}, refs = {}, devs = {}, brs = {}, countries = {}, hours = {};
  all.forEach(function (v) {
    Object.keys(v.pages || {}).forEach(function (p) { pages[p] = (pages[p] || 0) + v.pages[p]; });
    if (v.ref) refs[v.ref] = (refs[v.ref] || 0) + (v.hits || 0);
    if (v.device) devs[v.device] = (devs[v.device] || 0) + 1;
    if (v.browser) brs[v.browser] = (brs[v.browser] || 0) + 1;
    if (v.country) countries[v.country] = (countries[v.country] || 0) + 1;
  });
  const top = function (o, n) { return Object.keys(o).map(function (k) { return { k: k, n: o[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, n || 10); };
  const repeat = all.slice().sort(function (a, b) { return (b.hits || 0) - (a.hits || 0); }).slice(0, 20).map(function (v) {
    return { vid: v.vid, name: v.name || '', phone: v.phone || '', hits: v.hits || 0, first: v.first || '', last: v.last || '', device: v.device || '', browser: v.browser || '', country: v.country || '', ref: v.ref || '', lastPage: v.lastPage || '' };
  });
  const today = doc.days[day] || { hits: 0, vids: {} };
  return {
    today: { hits: today.hits || 0, uniq: Object.keys(today.vids || {}).length },
    week: sum(days7), month: sum(days30),
    total: { visitors: all.length, hits: all.reduce(function (s, v) { return s + (v.hits || 0); }, 0) },
    pages: top(pages, 12), refs: top(refs, 8), devices: top(devs, 6), browsers: top(brs, 6), countries: top(countries, 10),
    repeat: repeat,
    updated: doc.updated || ''
  };
}
async function complaintHandle(req, env, u) {
  const part = u.pathname.split('/').filter(Boolean)[1] || '';
  const cors = { 'access-control-allow-origin': SHOP_ORIGIN, 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', 'cache-control': 'no-store' };
  const js = function (o, st) { return new Response(JSON.stringify(o), { status: st || 200, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, cors) }); };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return js({ ok: false, error: 'POST بس.' }, 405);
  let body = null;
  try { body = await req.json(); } catch (e) { body = null; }
  if (!body) return js({ ok: false, error: 'الطلب مش سليم.' }, 400);
  if (part === 'send') {
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return js({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const type = String(body.type || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 1000);
    const name = String(body.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const phone = String(body.phone || '').replace(/[^0-9]/g, '').slice(0, 15);
    const order = String(body.order || '').replace(/[^0-9٠-٩]/g, '').slice(0, 12);
    if (!type) return js({ ok: false, error: 'اختار نوع الشكوى.' }, 400);
    if (text.length < 3) return js({ ok: false, error: 'اكتب تفاصيل الشكوى.' }, 400);
    const item = { id: 'cm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), slug: slug, type: type, text: text, name: name, phone: phone, order: order, replies: [] };
    await appendVerified(env, cmpPath(), 'items', item, 'شكوى جديدة — ' + slug);
    try { await shopLogAppend(env, slug, 'customer', 'شكوى للإدارة', type + ' — ' + text.slice(0, 40)); } catch (e) {}
    return js({ ok: true, id: item.id });
  }
  if (part === 'mine') {
    const ids = (Array.isArray(body.ids) ? body.ids : []).map(String).slice(0, 30);
    if (!ids.length) return js({ ok: true, items: [] });
    const doc = await cmpRead(env);
    const mine = doc.items.filter(function (x) { return ids.indexOf(x.id) > -1; }).map(function (x) {
      return { id: x.id, at: x.at, type: x.type, text: x.text, order: x.order, replies: x.replies || [] };
    });
    return js({ ok: true, items: mine });
  }
  return js({ ok: false, error: 'مسار مش معروف.' }, 404);
}
async function contactHandle(req, env, u) {
  const part = u.pathname.split('/').filter(Boolean)[1] || '';
  const cors = { 'access-control-allow-origin': SHOP_ORIGIN, 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', 'cache-control': 'no-store' };
  const js = function (o, st) { return new Response(JSON.stringify(o), { status: st || 200, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, cors) }); };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return js({ ok: false, error: 'POST بس.' }, 405);
  let body = null;
  try { body = await req.json(); } catch (e) { body = null; }
  if (!body) return js({ ok: false, error: 'الطلب مش سليم.' }, 400);
  if (part === 'send') {
    const name = String(body.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const phone = String(body.phone || '').replace(/[^0-9]/g, '').slice(0, 15);
    const subject = String(body.subject || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 1500);
    if (name.length < 2) return js({ ok: false, error: 'اكتب اسمك.' }, 400);
    if (text.length < 3) return js({ ok: false, error: 'اكتب رسالتك.' }, 400);
    if (phone && (phone.length < 8 || phone.length > 15)) return js({ ok: false, error: 'رقم الموبايل مش صحيح.' }, 400);
    const m = { id: vmsgId(), at: new Date().toISOString(), name: name, phone: phone, subject: subject, text: text, replies: [] };
    await appendVerified(env, vmsgPath(), 'msgs', m, 'رسائل الزوار');
    return js({ ok: true, id: m.id });
  }
  if (part === 'mine') {
    const ids = (Array.isArray(body.ids) ? body.ids : []).map(String).slice(0, 30);
    if (!ids.length) return js({ ok: true, msgs: [] });
    const doc = await vmsgRead(env);
    const mine = doc.msgs.filter(function (m) { return ids.indexOf(m.id) > -1; }).map(function (m) {
      return { id: m.id, at: m.at, text: m.text, subject: m.subject, replies: m.replies || [] };
    });
    return js({ ok: true, msgs: mine });
  }
  return js({ ok: false, error: 'مسار مش معروف.' }, 404);
}
async function statsHandle(req, env, u) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: ownerCors() });
  const part = u.pathname.split('/').filter(Boolean)[1] || '';
  if (part === 'hit' && req.method === 'POST') return await statsHit(req, env);
  if (part === 'summary') {
    let given = req.headers.get('x-admin-pass') || '';
    if (!given && req.method === 'POST') {
      try { const b = await req.json(); given = String((b && b.p) || ''); } catch (e) {}
    }
    if (!env.ADMIN_PASS || !safeEq(given, env.ADMIN_PASS)) return ownerJson({ ok: false, error: 'كلمة السر غلط.' }, 401);
    try { await statsFlush(env); } catch (e) {}
    const doc = await statsLoad(env);
    return ownerJson({ ok: true, stats: statsSummary(doc) });
  }
  return ownerJson({ ok: false, error: 'مسار مش معروف.' }, 404);
}

async function shopHandle(req, env, u) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: shopCors() });
  const part = u.pathname.split('/').filter(Boolean)[1] || '';
  if (part === 'data') {
    const slug = String(u.searchParams.get('slug') || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const d = await shopRead(env, slug);
    if (!d) return shopJson({ ok: false, error: 'المحل مش موجود.' }, 404);
    let ratings = { avg: 0, count: 0 };
    try { const ord0 = await shopOrdersRead(env, slug); ratings = shopRatingSummary(ord0.orders); } catch (e) {}
    return shopJson({ ok: true, slug: slug, shop: d, ratings: ratings });
  }
  if (part === 'order' && req.method === 'GET') {
    const slug = String(u.searchParams.get('slug') || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const list = await shopOrderTrack(env, slug, u.searchParams.get('no') || '', u.searchParams.get('phone') || '');
    if (!list.length) return shopJson({ ok: false, error: 'مفيش طلب بالرقم ده.' }, 404);
    return shopJson({ ok: true, orders: list, statuses: SHOP_STATUSES });
  }
  if (req.method !== 'POST') return shopJson({ ok: false, error: 'POST بس.' }, 405);
  let body = null;
  try { body = await req.json(); } catch (e) { body = null; }
  if (!body) return shopJson({ ok: false, error: 'الطلب مش JSON سليم.' }, 400);
  if (part === 'order-cancel') {
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const doc = await shopOrdersRead(env, slug);
    const key = shopDigits(body.no);
    const o = doc.orders.find(function (x) { return shopDigits(x.no) === key; });
    if (!o) return shopJson({ ok: false, error: 'مفيش طلب بالرقم ده.' }, 404);
    if (shopPhoneKey(o.phone) !== shopPhoneKey(body.phone)) return shopJson({ ok: false, error: 'رقم التليفون مش مطابق للطلب.' }, 403);
    if (['جديد', 'تمت الموافقة'].indexOf(o.status) < 0) return shopJson({ ok: false, error: 'الطلب خلاص بدأ يتجهّز — الإلغاء مبقاش متاح. كلم المحل.' }, 409);
    o.status = 'ملغي';
    o.statusAt = new Date().toISOString();
    const why = String(body.reason || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (why.length < 3) return shopJson({ ok: false, error: 'سبب الإلغاء إلزامي — اكتب سبب الإلغاء.' }, 400);
    o.cancelReason = why;
    o.cancelledBy = 'customer';
    o.cancelledAt = o.statusAt;
    await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: إلغاء طلب ' + key);
    await shopLogAppend(env, slug, 'customer', 'العميل لغى طلبه', 'طلب ' + key);
    return shopJson({ ok: true, order: o });
  }
  if (part === 'order-edit') {
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const doc = await shopOrdersRead(env, slug);
    const key = shopDigits(body.no);
    const o = doc.orders.find(function (x) { return shopDigits(x.no) === key; });
    if (!o) return shopJson({ ok: false, error: 'مفيش طلب بالرقم ده.' }, 404);
    if (shopPhoneKey(o.phone) !== shopPhoneKey(body.phone)) return shopJson({ ok: false, error: 'رقم التليفون مش مطابق للطلب.' }, 403);
    if (o.status !== 'جديد') return shopJson({ ok: false, error: 'الطلب خلاص بدأ يتجهّز — التعديل مبقاش متاح. كلم المحل.' }, 409);
    const shopDoc = await shopRead(env, slug);
    if (!shopDoc) return shopJson({ ok: false, error: 'المحل مش موجود.' }, 404);
    const byId = {};
    (shopDoc.products || []).forEach(function (p) { byId[String(p.id)] = p; });
    const wanted = Array.isArray(body.items) ? body.items : [];
    const items = [];
    let total = 0;
    wanted.forEach(function (it) {
      const p = byId[String(it.id)];
      if (!p) return;
      let q = Math.floor(Number(it.qty));
      if (!isFinite(q) || q <= 0) return;
      if (q > 99) q = 99;
      const price = Number(p.price) || 0;
      const line = Math.round(price * q * 100) / 100;
      items.push({ id: p.id, name: p.name, price: price, unit: p.unit || '', qty: q, line: line });
      total += line;
    });
    if (!items.length) return shopJson({ ok: false, error: 'الطلب لازم يبقى فيه منتج واحد على الأقل — لو عايز تلغي الطلب استخدم «إلغاء الطلب».' }, 400);
    o.items = items;
    o.total = Math.round(total * 100) / 100;
    o.editedAt = new Date().toISOString();
    o.editedBy = 'customer';
    o.editedCount = Number(o.editedCount || 0) + 1;
    await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: تعديل طلب ' + key);
    await shopLogAppend(env, slug, 'customer', 'تعديل طلب', 'طلب ' + key + ' — ' + o.total + ' ج.م');
    return shopJson({ ok: true, order: o });
  }
  if (part === 'order-msg') {
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const text = String(body.text || '').trim().slice(0, 300);
    if (!text) return shopJson({ ok: false, error: 'الرسالة فاضية.' }, 400);
    const who = body.who === 'shop' ? 'shop' : (body.who === 'owner' ? 'owner' : 'customer');
    const doc = await shopOrdersRead(env, slug);
    const key = shopDigits(body.no);
    const o = doc.orders.find(function (x) { return shopDigits(x.no) === key; });
    if (!o) return shopJson({ ok: false, error: 'مفيش طلب بالرقم ده.' }, 404);
    if (who === 'customer') {
      if (shopPhoneKey(o.phone) !== shopPhoneKey(body.phone)) return shopJson({ ok: false, error: 'رقم التليفون مش مطابق للطلب.' }, 403);
    } else {
      const ok = await shopAuthedSlug(env, slug, body.password);
      if (!ok) return shopJson({ ok: false, error: 'كلمة السر غلط.' }, 401);
    }
    o.msgs = o.msgs || [];
    o.msgs.push({ at: new Date().toISOString(), who: who, text: text });
    await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: رسالة على طلب ' + key);
    await shopLogAppend(env, slug, who === 'customer' ? 'customer' : 'shop', 'رسالة على طلب', 'طلب ' + key + ': ' + text.slice(0, 60));
    return shopJson({ ok: true, order: o });
  }
  if (part === 'order-msg') {
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const text = String(body.text || '').trim().slice(0, 300);
    if (!text) return shopJson({ ok: false, error: 'الرسالة فاضية.' }, 400);
    const who = body.who === 'shop' ? 'shop' : (body.who === 'owner' ? 'owner' : 'customer');
    const doc = await shopOrdersRead(env, slug);
    const key = shopDigits(body.no);
    const o = doc.orders.find(function (x) { return shopDigits(x.no) === key; });
    if (!o) return shopJson({ ok: false, error: 'مفيش طلب بالرقم ده.' }, 404);
    if (who === 'customer') {
      if (shopPhoneKey(o.phone) !== shopPhoneKey(body.phone)) return shopJson({ ok: false, error: 'رقم التليفون مش مطابق للطلب.' }, 403);
    } else {
      const ok = await shopAuthedSlug(env, slug, body.password);
      if (!ok) return shopJson({ ok: false, error: 'كلمة السر غلط.' }, 401);
    }
    o.msgs = o.msgs || [];
    o.msgs.push({ at: new Date().toISOString(), who: who, text: text });
    await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: رسالة على طلب ' + key);
    await shopLogAppend(env, slug, who === 'customer' ? 'customer' : 'shop', 'رسالة على طلب', 'طلب ' + key + ': ' + text.slice(0, 60));
    return shopJson({ ok: true, order: o });
  }
  if (part === 'order') {
    const preOrd = await shopRead(env, String(body.slug || 'demo')).catch(function () { return null; });
    if (preOrd && preOrd.deleted) return shopJson({ ok: false, error: 'المتجر مش متاح دلوقتي.' }, 403);
    if (preOrd && preOrd.off) return shopJson({ ok: false, error: 'المحل موقوف دلوقتي — مش بنستقبل طلبات.' }, 403);
    if (preOrd && preOrd.paused) return shopJson({ ok: false, error: 'صفحة عرض المحل متوقفة دلوقتي — مش بنستقبل طلبات.' }, 403);
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    try {
      const o = await shopOrderCreate(env, slug, body);
      await shopLogAppend(env, slug, 'customer', 'طلب جديد', 'طلب ' + o.no + ' — ' + o.total + ' ج.م — ' + (o.name || ''));
      return shopJson({ ok: true, order: o });
    } catch (e) {
      return shopJson({ ok: false, error: String(e.message || e) }, 400);
    }
  }
  if (part === 'help') {
    /* صاحب المحل نسي كلمة السر: بيبعت طلب للإدارة من غير باسورد (بحد أقصى رسالة كل ١٠ دقايق). */
    const slug = String(body.slug || '');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (text.length < 5) return shopJson({ ok: false, error: 'اكتب رسالتك الأول.' }, 400);
    const ip = String(req.headers.get('cf-connecting-ip') || '');
    if (ip && env && env.EZ_STATE) {
      const k = 'help:' + slug + ':' + ip;
      try { const seen = await env.EZ_STATE.get(k); if (seen) return shopJson({ ok: false, error: 'وصلتنا رسالتك بالفعل — استنى شوية قبل ما تبعت تاني.' }, 429); } catch (e) {}
      try { await env.EZ_STATE.put(k, '1', { expirationTtl: 600 }); } catch (e) {}
    }
    const doc = await shopChatRead(env, slug);
    doc.msgs = doc.msgs || [];
    doc.msgs.push({ id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), who: 'shop', text: text, help: true });
    await shopChatWrite(env, slug, doc);
    await shopLogAppend(env, slug, 'shop', 'طلب استعادة كلمة السر', text.slice(0, 60));
    return shopJson({ ok: true });
  }
  if (part === 'chat' || part === 'chat-list') {
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const authed = await shopAuthedSlug(env, slug, body.password);
    if (!authed) return shopJson({ ok: false, error: 'كلمة السر غلط.' }, 401);
    const chat = await shopChatRead(env, slug);
    if (part === 'chat-list') {
      chat.shopSeenAt = new Date().toISOString();
      await shopChatWrite(env, slug, chat);
      return shopJson({ ok: true, msgs: chat.msgs });
    }
    const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 800);
    if (text.length < 2) return shopJson({ ok: false, error: 'اكتب رسالتك الأول.' }, 400);
    const item2 = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), who: 'shop', text: text };
    const doc3 = await appendVerified(env, shopChatPath(slug), 'msgs', item2, 'متجر: رسالة من صاحب المحل ' + slug);
    await shopLogAppend(env, slug, 'shop', 'رسالة للإدارة', text.slice(0, 60));
    return shopJson({ ok: true, msgs: doc3.msgs });
  }
  if (part === 'rate') {
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const doc = await shopOrdersRead(env, slug);
    const key = shopDigits(body.no);
    const o = doc.orders.find(function (x) { return shopDigits(x.no) === key; });
    if (!o) return shopJson({ ok: false, error: 'مفيش طلب بالرقم ده.' }, 404);
    if (shopPhoneKey(o.phone) !== shopPhoneKey(body.phone)) return shopJson({ ok: false, error: 'رقم التليفون مش مطابق للطلب.' }, 403);
    if (o.status !== 'تم الاستلام') return shopJson({ ok: false, error: 'التقييم بيبقى بعد استلام الطلب بس.' }, 409);
    if (Number(o.rating) >= 1) return shopJson({ ok: false, error: 'الطلب ده اتقيّم خلاص — تقييم واحد لكل طلب.' }, 409);
    const stars = Math.round(Number(body.stars));
    if (!(stars >= 1 && stars <= 5)) return shopJson({ ok: false, error: 'اختار تقييم من نجمة لخمس نجوم.' }, 400);
    const txt = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    o.rating = stars;
    o.ratingText = txt;
    o.ratedAt = new Date().toISOString();
    o.ratedBy = String(o.name || '').slice(0, 60);
    await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: تقييم طلب ' + key);
    await shopLogAppend(env, slug, 'customer', 'تقييم طلب', 'طلب ' + key + ' — ' + stars + '/5');
    return shopJson({ ok: true, rating: stars, ratings: shopRatingSummary(doc.orders) });
  }
  if (!(await shopAuthedSlug(env, String(body.slug || 'demo'), body.password))) return shopJson({ ok: false, error: 'كلمة السر غلط.' }, 401);
  if (part === 'login') {
    await shopLogAppend(env, String(body.slug || 'demo'), 'shop', 'دخول لوحة المحل', '');
    return shopJson({ ok: true });
  }
  if (part === 'upload') {
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const b64 = String(body.b64 || '').replace(/^data:[^,]+,/, '');
    if (b64.length < 100) return shopJson({ ok: false, error: 'الصورة فاضية.' }, 400);
    let bytes;
    try { bytes = b64ToBytes(b64); } catch (e) { return shopJson({ ok: false, error: 'الصورة مش سليمة.' }, 400); }
    if (bytes.length > 1200 * 1024) return shopJson({ ok: false, error: 'الصورة كبيرة — خليها أقل من ١ ميجا.' }, 413);
    const ext = /^image\/png/i.test(String(body.type || '')) ? 'png' : 'jpg';
    const kind = String(body.kind || '').toLowerCase();
    let id;
    if (kind === 'logo') id = 'logo';
    else {
      id = String(body.id || '').replace(/[^a-z0-9-]/gi, '').toLowerCase().slice(0, 24);
      if (!id) return shopJson({ ok: false, error: 'معرّف الصورة ناقص.' }, 400);
    }
    const hash = await shortHash(bytes);
    const path = 'data/shop-' + slug + '-' + id + '-' + hash + '.' + ext;
    try { await ghPutBinary(env, path, b64, 'متجر: صورة ' + id); }
    catch (e) { return shopJson({ ok: false, error: 'مقدرناش نرفع الصورة: ' + String(e.message || e) }, 502); }
    if (!(await ghFileOk(env, path))) return shopJson({ ok: false, error: 'الصورة اترفعت بس الملف مش ظاهر في الموقع — جرّب ترفعها تاني.' }, 502);
    await shopLogAppend(env, slug, 'shop', 'صاحب المحل رفع صورة', path);
    return shopJson({ ok: true, url: 'https://ezbet-zaki.github.io/' + path, path: path });
  }
  if (part === 'orders') {
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const doc = await shopOrdersRead(env, slug);
    return shopJson({ ok: true, orders: doc.orders, statuses: SHOP_STATUSES });
  }
  if (part === 'order-status') {
    const slug = String(body.slug || 'demo');
    const st = String(body.status || '');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const authed = await shopAuthedSlug(env, slug, body.password);
    if (!authed) return shopJson({ ok: false, error: 'كلمة السر غلط.' }, 401);
    if (SHOP_STATUSES.indexOf(st) < 0) return shopJson({ ok: false, error: 'حالة غير معروفة.' }, 400);
    const doc = await shopOrdersRead(env, slug);
    const key = shopDigits(body.no);
    const o = doc.orders.find(function (x) { return shopDigits(x.no) === key; });
    if (!o) return shopJson({ ok: false, error: 'مفيش طلب بالرقم ده.' }, 404);
    let reason = '';
    if (st === 'ملغي') {
      reason = String(body.reason || '').replace(/\s+/g, ' ').trim().slice(0, 200);
      if (reason.length < 3) return shopJson({ ok: false, error: 'سبب الإلغاء إلزامي — اكتب سبب الإلغاء.' }, 400);
      o.cancelReason = reason;
      o.cancelledBy = 'shop';
      o.cancelledAt = new Date().toISOString();
    }
    o.status = st;
    o.statusAt = new Date().toISOString();
    await ghPutJson(env, shopOrdersPath(slug), doc, 'متجر: طلب ' + key + ' → ' + st);
    await shopLogAppend(env, slug, 'shop', 'صاحب المحل غيّر حالة طلب', 'طلب ' + key + ' → ' + st + (reason ? ' — السبب: ' + reason : ''));
    return shopJson({ ok: true, order: o });
  }
  if (part === 'pause') {
    /* صاحب المحل: يوقف/يشغّل صفحة العرض بتاعته — ممنوع لو الإدارة هي اللي وقفتها */
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    if (!(await shopAuthedSlug(env, slug, body.password))) return shopJson({ ok: false, error: 'كلمة السر غلط.' }, 401);
    const st = await shopStateRead(env, slug);
    const on = !!body.paused;
    if (!on && String((st && st.pausedBy) || '') === 'admin') return shopJson({ ok: false, error: 'صفحة العرض موقوفة من الإدارة — تواصل مع الإدارة لتشغيلها.' }, 403);
    const next = Object.assign({}, st, { paused: on, pausedBy: on ? 'owner' : '', at: new Date().toISOString() });
    await shopStateWrite(env, slug, next);
    await shopLogAppend(env, slug, 'owner', on ? 'صاحب المحل وقف صفحة العرض' : 'صاحب المحل شغّل صفحة العرض', slug);
    return shopJson({ ok: true, paused: on, pausedBy: next.pausedBy });
  }
  if (part === 'save') {
    const slug = String(body.slug || 'demo');
    if (!SHOP_SLUG_OK.test(slug)) return shopJson({ ok: false, error: 'معرّف المحل غلط.' }, 400);
    const preShop = await shopRead(env, slug).catch(function () { return null; });
    if (preShop && preShop.deleted) return shopJson({ ok: false, error: 'المتجر اتحذف — مش متاح.' }, 403);
    if (preShop && preShop.off) return shopJson({ ok: false, error: 'المحل موقوف من الإدارة — تواصل مع الإدارة للتشغيل.' }, 403);
    // صفحة العرض الموقوفة مش بتمنع صاحب المحل من الإضافة والتعديل — بس بتمنع العرض للزوار.
    const products = shopCleanList(body.products);
    if (!products.length) return shopJson({ ok: false, error: 'مفيش منتجات سليمة.' }, 400);
    const cur = await shopRead(env, slug);
    const doc = {
      name: String(body.name || (cur && cur.name) || '').slice(0, 60),
      tagline: String(body.tagline || (cur && cur.tagline) || '').slice(0, 90),
      logo: String(body.logo != null ? body.logo : ((cur && cur.logo) || '')).slice(0, 300),
      phone: String(body.phone != null ? body.phone : ((cur && cur.phone) || '')).replace(/[^0-9+ ]/g, '').trim().slice(0, 24),
      currency: 'ج.م',
      updated: new Date().toISOString(),
      products: products
    };
    try { await shopWrite(env, slug, doc); }
    catch (e) { return shopJson({ ok: false, error: 'مقدرناش نحفظ دلوقتي: ' + String(e.message || e) }, 502); }
    await shopLogAppend(env, slug, 'shop', 'صاحب المحل حفظ المنتجات', products.length + ' منتج');
    return shopJson({ ok: true, count: products.length, updated: doc.updated });
  }
  return shopJson({ ok: false, error: 'مسار مش معروف.' }, 404);
}

export default {
  async scheduled(event, env, ctx) {
    ENV = env;
    ctx.waitUntil((async function () {
      const n = cairoNow();
      /* طقس الأول: 12 بالليل و7 الصبح — قبل أي حاجة تقيلة عشان ميتلغيش */
      try {
        /* قرار ٢٩ ديسمبر: ممنوع أي إشعار طقس بين ١٢ بالليل و٦ الصبح.
           كان بيتبعت digest الساعة ١٢ بالليل — اتشال. اليومي بقى ٧ الصبح بس،
           وإشعار الطقس اللي زياد طلبه ١٠ الصبح بيتبعت من برّه الوركر.
           الاستثناء: تنبيهات الطوارئ (مطر/رياح) من alertOnce مش متأثرة بالقرار ده. */
        if (n.h === 7 && n.m < 6) await weatherDigest(env, 'morning');
      } catch (e) {}
      /* الأخبار لوحدها كل دقيقة: خفيفة (طلب واحد) وبكده حد الطلبات مبيخلصش قبلها */
      /* الأخبار والماتشات في استدعاءين منفصلين (بالتبادل كل دقيقة) — عشان حد الطلبات
         (٥٠ طلب في الاستدعاء) ميتعدّاش وكل الإشعارات تفضل شغالة */
      /* لو KV مش بتقبل كتابة (حصة اليوم خلصت) مفيش أي إرسال: أي إشعار هيتبعت
         مش هيتسجل، والسايكل اللي بعده هيبعته تاني — وده اللي عمل تكرار ٢٧ ديسمبر */
      if (!(await kvWritable(env))) return;
      if (n.m % 2 === 0) { try { await newsTick(env); } catch (e) { await alertOnce(env, 'news', e); } }
      else { try { await tick(env); } catch (e) { await alertOnce(env, 'tick', e); } }
      if (n.h === 9 && n.m < 15) { try { await morningDigest(env, false); } catch (e) {} }
    })());
  },
  async fetch(req, env) {
    ENV = env;
    const u = new URL(req.url);
    if (u.pathname.startsWith('/shop/')) return await shopHandle(req, env, u);
    if (u.pathname.startsWith('/owner/')) return await ownerHandle(req, env, u);
    if (u.pathname.startsWith('/contact/')) return await contactHandle(req, env, u);
    if (u.pathname.startsWith('/complaint/')) return await complaintHandle(req, env, u);
    if (u.pathname.startsWith('/stats/')) return await statsHandle(req, env, u);
    if (u.pathname.startsWith('/admin/publish/')) return await adminPublish(req, env, u);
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
      const lim = u.searchParams.get('limit') || '6';
      const r = await fetch('https://api.onesignal.com/notifications?app_id=' + APP_ID + '&limit=' + encodeURIComponent(lim), { headers: { authorization: 'Key ' + key } });
      const j = await r.json().catch(function () { return null; });
      const list = ((j && j.notifications) || []).map(function (n) {
        return { id: n.id, head: (n.headings && n.headings.ar) || '', body: (n.contents && n.contents.ar) || '', at: n.queued_at, ok: n.successful, fail: n.failed };
      });
      return new Response(JSON.stringify(list), { headers: { 'content-type': 'application/json' } });
    }
    if (u.pathname === '/pushtag') {
      /* إشعار تجريبي بالوسم — بيرجع رد OneSignal بالحرف */
      const key = env.ONESIGNAL_REST_KEY;
      if (!key) return new Response('no key', { status: 500 });
      const tag = u.searchParams.get('tag') || '';
      if (!tag) return new Response(JSON.stringify({ error: 'no tag' }), { status: 400, headers: { 'content-type': 'application/json' } });
      const body = {
        app_id: APP_ID,
        filters: [{ field: 'tag', key: tag, relation: '=', value: '1' }],
        headings: { ar: 'تجربة إشعار الماتش', en: 'test' },
        contents: { ar: 'ده اختبار لمتابعة الماتش — لو وصلك يبقى الإشعارات بتوصل صح.', en: 'test' },
        chrome_web_icon: ICON,
        url: SITE + '/match.html?fg=fg-375975',
        ttl: 600
      };
      const rr = await fetch('https://api.onesignal.com/notifications?c=web', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
        body: JSON.stringify(body)
      });
      const txt = await rr.text();
      return new Response(JSON.stringify({ tag: tag, status: rr.status, response: txt.slice(0, 400) }), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    }
    if (u.pathname === '/trytag') {
      const tag = u.searchParams.get('tag') || '';
      const kind = u.searchParams.get('kind') || 'pre24';
      const id = u.searchParams.get('id') || '';
      if (!tag || !id) return new Response('need tag & id', { status: 400 });
      const all = await filgoalAllDays();
      const m = all.find(function (x) { return x.id === id; });
      if (!m) return new Response('no match ' + id, { status: 404 });
      if (kind === 'next' && u.searchParams.get('nxhome')) {
        m._next = { id: u.searchParams.get('nxid') || '', home: u.searchParams.get('nxhome'), away: u.searchParams.get('nxaway'),
          kickoff: u.searchParams.get('nxkick') || '', venue: u.searchParams.get('nxvenue') || '' };
      } else if (kind === 'next') {
        let nx = null;
        const now = Date.now();
        for (const x of all) {
          if (x.state !== 'pre' || !isFinite(Date.parse(x.kickoff)) || Date.parse(x.kickoff) <= now || x.id === m.id) continue;
          if (norm(x.home) === norm(m.home) || norm(x.away) === norm(m.home) || norm(x.home) === norm(m.away) || norm(x.away) === norm(m.away)) {
            if (!nx || Date.parse(x.kickoff) < Date.parse(nx.kickoff)) nx = x;
          }
        }
        if (!nx) return new Response('no next match for ' + id, { status: 404 });
        m._next = nx;
      }
      const r = await send(env, m, kind, tag);
      return new Response(JSON.stringify({ tag: tag, kind: kind, match: m.id, res: r }), { headers: { 'content-type': 'application/json' } });
    }
    if (u.pathname === '/pushtest') {
      /* إشعار تجريبي لاشتراك واحد بس — تشخيص. بيرجع رد OneSignal بالحرف */
      const key = env.ONESIGNAL_REST_KEY;
      if (!key) return new Response('no key', { status: 500 });
      const idx = parseInt(u.searchParams.get('i') || '-1', 10);
      const r = await fetch('https://onesignal.com/api/v1/players?app_id=' + APP_ID + '&limit=300', { headers: { authorization: 'Basic ' + key } });
      const j = await r.json().catch(function () { return null; });
      const ps = (j && j.players) || [];
      const p2 = (idx >= 0 && idx < ps.length) ? ps[idx] : null;
      if (!p2) return new Response(JSON.stringify({ error: 'no such index', total: ps.length }), { status: 400, headers: { 'content-type': 'application/json' } });
      const body = {
        app_id: APP_ID,
        include_subscription_ids: [p2.id],
        headings: { ar: 'تجربة إشعارات', en: 'test' },
        contents: { ar: 'إشعار تجريبي للتأكد إن الإشعارات واصلة على الجهاز ده.', en: 'test' },
        chrome_web_icon: ICON,
        url: SITE + '/match.html?fg=fg-375975',
        ttl: 600
      };
      const rr = await fetch('https://api.onesignal.com/notifications?c=web', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
        body: JSON.stringify(body)
      });
      const txt = await rr.text();
      return new Response(JSON.stringify({
        index: idx,
        invalid: !!p2.invalid_identifier,
        notification_types: p2.notification_types,
        device_type: p2.device_type,
        last_active: p2.last_active ? new Date(p2.last_active * 1000).toISOString() : null,
        tags: Object.keys(p2.tags || {}),
        status: rr.status,
        response: txt.slice(0, 400)
      }), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    }
    if (u.pathname === '/subs') {
      /* تشخيص الاشتراكات — بدون أي بيانات حساسة: مفيش توكينات ولا IPs ولا معرّفات أجهزة */
      const key = env.ONESIGNAL_REST_KEY;
      if (!key) return new Response('no key', { status: 500 });
      const r = await fetch('https://onesignal.com/api/v1/players?app_id=' + APP_ID + '&limit=50', { headers: { authorization: 'Basic ' + key } });
      const j = await r.json().catch(function () { return null; });
      const ids = ((j && j.players) || []).map(function (p) { return p.id; });
      const details = [];
      for (const pid of ids) {
        try {
          const rd = await fetch('https://onesignal.com/api/v1/players/' + pid + '?app_id=' + APP_ID, { headers: { authorization: 'Basic ' + key } });
          const pd = await rd.json();
          details.push({ tags: Object.keys(pd.tags || {}), types: pd.notification_types, invalid: !!pd.invalid_identifier, device_type: pd.device_type, last_active: pd.last_active ? new Date(pd.last_active * 1000).toISOString() : null });
        } catch (e) { details.push({ err: String(e) }); }
      }
      const list = ((j && j.players) || []).map(function (p) {
        return {
          tags: Object.keys(p.tags || {}),
          model: p.device_model || '',
          invalid: !!p.invalid_identifier,
          types: (p.notification_types === undefined ? null : p.notification_types),
          last_active: p.last_active ? new Date(p.last_active * 1000).toISOString() : null,
          created: p.created_at ? new Date(p.created_at * 1000).toISOString() : null
        };
      });
      return new Response(JSON.stringify({ total: (j && j.total_count) || list.length, subs: list, details: details }), { headers: { 'content-type': 'application/json; charset=utf-8' } });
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
    if (u.pathname === '/kvtest') {
      if (!pushKeyOk(req, env)) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'content-type': 'application/json' } });
      const o = { hasEnv: !!(env && env.EZ_STATE), keys: Object.keys(env || {}) };
      try { o.get = String(await env.EZ_STATE.get('nope')); } catch (e) { o.getErr = String((e && e.message) || e); }
      try { await env.EZ_STATE.put('kvt:' + Date.now(), '1', { expirationTtl: 120 }); o.put = 'ok'; } catch (e) { o.putErr = String((e && e.message) || e); }
      return new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } });
    }
    if (u.pathname === '/published') {
      if (!pushKeyOk(req, env)) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'content-type': 'application/json' } });
      /* وكيل النشر بينادي المسار ده بعد ما ينشر: POST JSON
         { "kind": "bulletin" | "sports" | "weather", "fb": "<رابط بوست فيسبوك>", "title": "عنوان" }
         الإشعار بيفتح رابط البوست على طول. */
      let body = {};
      try { body = await req.json(); } catch (e) { body = {}; }
      const kind = String(body.kind || u.searchParams.get('kind') || '');
      const fb = String(body.fb || u.searchParams.get('fb') || '');
      /* رابط الفتح: صفحة open.html بتحوّله لـ intent:// على أندرويد (تفتح تطبيق فيسبوك)
         وبترجع للرابط الأصلي على الأيفون أو لو التطبيق مش متثبت */
      /* launch: رابط جاهز يتفتح زي ما هو (intent:// أو fb:// أو https) */
      const mode = String(body.mode || u.searchParams.get('mode') || 'facewebmodal').toLowerCase();
      let launch;
      if (mode === 'intent') {
        /* intent مباشر في حقل url — أندرويد بيفتح التطبيق ويرجع للمتصفح لو مش متثبت */
        launch = 'intent://' + fb.replace(/^https?:\/\//i, '') +
          '#Intent;scheme=https;package=com.facebook.katana;S.browser_fallback_url=' +
          encodeURIComponent(fb) + ';end';
      } else if (mode === 'facewebmodal') {
        /* بيفتح البوست نفسه جوه التطبيق */
        launch = 'fb://facewebmodal/f?href=' + encodeURIComponent(fb);
      } else if (mode === 'post') {
        const pid = (fb.match(/\/posts\/(\d+)/) || [])[1] || (fb.match(/[?&]story_fbid=(\d+)/) || [])[1];
        launch = pid ? ('fb://post/' + pid) : ('fb://facewebmodal/f?href=' + encodeURIComponent(fb));
      } else if (mode === 'reel') {
        const rid = (fb.match(/\/reel\/(\d+)/) || [])[1] || (fb.match(/\/videos\/(\d+)/) || [])[1];
        launch = rid ? ('fb://reel/' + rid) : ('fb://facewebmodal/f?href=' + encodeURIComponent(fb));
      } else if (mode === 'fb') {
        const mid = (fb.match(/[?&]id=(\d+)/) || [])[1] || (fb.match(/\/(\d{6,})/) || [])[1];
        launch = mid ? ('fb://profile/' + mid) : ('fb://facewebmodal/f?href=' + encodeURIComponent(fb));
      } else if (mode === 'https') {
        launch = fb;
      } else {
        /* الافتراضي: يفتح البوست/الفيديو جوه تطبيق فيسبوك */
        launch = 'fb://facewebmodal/f?href=' + encodeURIComponent(fb);
      }
      const title = String(body.title || '');
      const launchPre = String(body.launch || u.searchParams.get('launch') || '');
      if (!/^https:\/\/(www\.|m\.|web\.)?facebook\.com\/|^https:\/\/fb\.watch\//i.test(fb)) {
        return new Response(JSON.stringify({ error: 'fb must be a facebook.com link' }), { status: 400, headers: { 'content-type': 'application/json' } });
      }
      if (['bulletin', 'sports', 'weather'].indexOf(kind) === -1) {
        return new Response(JSON.stringify({ error: 'kind must be bulletin|sports|weather' }), { status: 400, headers: { 'content-type': 'application/json' } });
      }
      /* نفس النوع + نفس البوست ميتنشرش مرتين */
      const dk = 'pub:' + kind + ':' + fb;
      if (await stGet(dk)) return new Response(JSON.stringify({ error: 'duplicate', kind: kind, fb: fb }), { status: 409, headers: { 'content-type': 'application/json' } });
      /* العنوان والنص بييجوا من اللي بينشر زي ما هما — مفيش أي توليد من الـworker.
         لو العنوان مش موجود بنحط عنوان افتراضي بسيط بس. */
      const headIn = String(body.head || u.searchParams.get('head') || '').trim();
      const bodyIn = String(body.body || u.searchParams.get('body') || '').trim();
      let head = headIn, text = bodyIn || title, filters = null, all = false;
      if (kind === 'bulletin') {
        if (!head) head = 'النشرة نزلت';
        all = true;
      } else if (kind === 'sports') {
        if (!head) head = 'أخبار الرياضة نزلت';
        filters = [{ field: 'tag', key: sectionTag('sports'), relation: '=', value: '1' }];
      } else if (kind === 'weather') {
        if (!head) head = 'تحديث الطقس نزل';
        filters = [];
        AREAS.forEach(function (a, i) {
          if (i) filters.push({ operator: 'OR' });
          filters.push({ field: 'tag', key: areaTag(a[0]), relation: '=', value: '1' });
        });
      } else {
        return new Response(JSON.stringify({ error: 'kind must be bulletin|sports|weather' }), { status: 400, headers: { 'content-type': 'application/json' } });
      }
      const key = env.ONESIGNAL_REST_KEY;
      if (!key) return new Response(JSON.stringify({ error: 'no key' }), { status: 500, headers: { 'content-type': 'application/json' } });
      const payload = {
        app_id: APP_ID,
        headings: { ar: head, en: head },
        contents: { ar: text, en: text },
        chrome_web_icon: iconFor(kind),
        web_push_topic: uniq('pub-' + kind),
        url: launch,
        priority: 10,
        ttl: 86400
      };
      if (all) payload.included_segments = ['Total Users']; else payload.filters = filters;
      const rr = await fetch('https://api.onesignal.com/notifications?c=web', {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
        body: JSON.stringify(payload)
      });
      const txt = await rr.text();
      await stPut(dk, 1, 7 * 86400);
      return new Response(JSON.stringify({ kind: kind, at: new Date().toISOString(), url: launch, fb: fb, head: head, body: text, res: rr.status + ' ' + txt.slice(0, 160) }), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    }
    if (u.pathname === '/trynews') {
      if (!pushKeyOk(req, env)) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'content-type': 'application/json' } });
      const sec = u.searchParams.get('sec') || 'dakahlia';
      const res = await sendNews(env, { id: 'test-news', title: 'خبر تجريبي: صيانة طريق كفر الترعة الجديد الأسبوع الجاي' }, sec);
      return new Response(JSON.stringify({ sec: sec, at: new Date().toISOString(), res: res }), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    }
    if (u.pathname === '/trykind') {
      if (!pushKeyOk(req, env)) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'content-type': 'application/json' } });
      const q = u.searchParams;
      const m = {
        id: 'test-' + (q.get('kind') || 'x'),
        home: q.get('home') || 'الأهلي', away: q.get('away') || 'الزمالك',
        hs: q.get('hs') || '1', as: q.get('as') || '0',
        comp: q.get('comp') || 'الدوري المصري', kickoff: new Date(Date.now() + 30 * 60000).toISOString(),
        minute: q.get('min') || '34', link: SITE + '/sports.html',
        _scorer: q.get('scorer') || '', _goalTeam: q.get('team') || '', _redPlayer: 'محمد شريف', _redTeam: 'الأهلي', _redMinute: '55',
        _uniqTopic: q.get('uniq') === '1', _force: true
      };
      const res = await send(env, m, q.get('kind') || 'goal');
      return new Response(JSON.stringify({ kind: q.get('kind'), at: new Date().toISOString(), res: res }), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    }
    if (u.pathname === '/one') {
      if (!pushKeyOk(req, env)) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'content-type': 'application/json' } });
      const area = u.searchParams.get('area') || 'ezba';
      const n = u.searchParams.get('n') || '1';
      const res = await sendRaw(env, areaTag(area), 'تنبيه طقس تجريبي', 'إشعار تجريبي من موقع عزبة زكي — لو وصلك يبقى التنبيهات شغالة. تقدر تقفلها من صفحة الإشعارات في أي وقت.', SITE + '/weather.html', uniq('one' + n));
      return new Response(JSON.stringify({ n: n, at: new Date().toISOString(), res: res }), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    }
    if (u.pathname === '/stack3') {
      if (!pushKeyOk(req, env)) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'content-type': 'application/json' } });
      const out = [];
      const tag = areaTag(u.searchParams.get('area') || 'ezba');
      for (let i = 1; i <= 3; i++) {
        const res = await sendRaw(env, tag, 'تجربة تكديس ' + i, 'إشعار رقم ' + i + ' من ٣ — لو ظهرت التلاتة منفصلين يبقى التكديس شغال', SITE + '/weather.html', uniq('stack' + i));
        out.push({ n: i, at: new Date().toISOString(), res: res });
        await new Promise(function (r) { setTimeout(r, 2000); });
      }
      return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    }
    if (u.pathname === '/testall') {
      if (!pushKeyOk(req, env)) return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'content-type': 'application/json' } });
      const out = [];
      const jobs = [];
      [['الأهلي', 'ماتش الأهلي النهاردة 8:00 م على beIN SPORTS — (تجربة إشعارات من عزبة زكي)'],
       ['الزمالك', 'ماتش الزمالك بكرة 6:00 م — (تجربة إشعارات من عزبة زكي)']
      ].forEach(function (t) {
        jobs.push({ kind: 'فريق', tag: teamTag(t[0]), head: 'تجربة · ماتش ' + t[0], body: t[1], url: SITE + '/sports.html' });
      });
      [['ezba', 'أخبار العزبة'], ['sherbin', 'أخبار شربين'], ['dakahlia', 'أخبار الدقهلية'],
       ['accidents', 'الحوادث'], ['sports', 'الرياضة'], ['variety', 'المنوعات'],
       ['damietta', 'أخبار دمياط'], ['education', 'تعليم']
      ].forEach(function (sec) {
        jobs.push({ kind: 'قسم', tag: sectionTag(sec[0]), head: 'تجربة · ' + sec[1],
          body: 'خبر جديد نزل في قسم ' + sec[1] + ' — (تجربة إشعارات من عزبة زكي)', url: SITE + '/section-' + sec[0] + '.html' });
      });
      for (const a of AREAS) {
        jobs.push({ kind: 'منطقة', tag: areaTag(a[0]), head: 'تجربة · طقس ' + a[1],
          body: 'طقس ' + a[1] + ' النهاردة: العظمى 21° والصغرى 9° والجو صافي — (تجربة إشعارات من عزبة زكي)', url: SITE + '/weather.html' });
      }
      for (const jb of jobs) {
        let res = '';
        try {
          res = await sendRaw(env, jb.tag, jb.head, jb.body, jb.url, 'test-' + jb.kind + '-' + jb.tag + '-' + Date.now());
        } catch (e) { res = 'err ' + String(e); }
        out.push({ kind: jb.kind, tag: jb.tag, head: jb.head, body: jb.body, at: new Date().toISOString(), res: res });
        await new Promise(function (r) { setTimeout(r, 1300); });
      }
      return new Response(JSON.stringify({ count: out.length, sent: out }), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    }
    if (u.pathname === '/wx') {
      const kind = u.searchParams.get('kind') || 'test';
      const r = await weatherDigest(env, kind);
      return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json; charset=utf-8' } });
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
    if (u.pathname === '/ver') return new Response(VER + ' ' + new Date().toISOString() + ' quiet=' + (quietNow() ? '1' : '0') + ' hour=' + cairoHour());
    if (u.pathname === '/tick') {
      try { FETCHES = 0; KV_OPS = 0; const r = await tick(env); r.sends = SENDS; r.fetches = FETCHES; r.kv = KV_OPS; return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } }); }
      catch (e) { return new Response(JSON.stringify({ error: String(e && e.message || e), sends: SENDS, fetches: FETCHES, kv: KV_OPS, stack: String(e && e.stack || '').slice(0, 900), stage: LAST_STAGE }), { status: 500, headers: { 'content-type': 'application/json' } }); }
    }
    if (u.pathname === '/run') {
      let r;
      try { const ns = await newsTick(env); const mm = await tick(env); r = { news: ns, matches: mm }; } catch (e) { return new Response(JSON.stringify({ error: String(e && e.message || e), stack: String(e && e.stack || '').slice(0, 900) }), { status: 500, headers: { 'content-type': 'application/json; charset=utf-8' } }); }
      return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } });
    }
    return new Response('ezbet-zaki push worker ok', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
};

/* ================= نشر من صفحة الإدارة (من غير توكن في المتصفح) ================= */
const PUB_REPO = 'ezbet-zaki/ezbet-zaki.github.io';
const PUB_BRANCH = 'main';
const PUB_ORIGIN = 'https://ezbet-zaki.github.io';
const PUB_MAX_FILE = 6 * 1024 * 1024;      /* ٦ ميجا للصورة الواحدة */
const PUB_MAX_TOTAL = 20 * 1024 * 1024;    /* ٢٠ ميجا للطلب كله */
const PUB_PATH_OK = /^(news\.json|photo-[a-z0-9][a-z0-9-]*\.jpg|cardicon-up-[a-z0-9][a-z0-9-]*\.png|news-[a-z0-9][a-z0-9-]*\.html)$/;

function pubCors(extra) {
  return Object.assign({
    'access-control-allow-origin': PUB_ORIGIN,
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type,x-admin-pass',
    'access-control-max-age': '86400',
    'cache-control': 'no-store'
  }, extra || {});
}
function pubJson(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: pubCors({ 'content-type': 'application/json; charset=utf-8' }) });
}
function safeEq(a, b) {
  a = String(a || ''); b = String(b || '');
  const n = Math.max(a.length, b.length);
  let d = a.length ^ b.length;
  for (let i = 0; i < n; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
async function ghApi(env, path, opt) {
  const o = opt || {};
  const r = await fetch('https://api.github.com' + path, {
    method: o.method || 'GET',
    headers: {
      authorization: 'Bearer ' + env.GH_TOKEN,
      accept: 'application/vnd.github+json',
      'content-type': 'application/json',
      'user-agent': 'ezbet-admin-publish/1.0'
    },
    body: o.body ? JSON.stringify(o.body) : undefined
  });
  const txt = await r.text();
  let j = null;
  try { j = JSON.parse(txt); } catch (e) {}
  if (!r.ok) {
    const err = new Error('github ' + r.status + ' ' + txt.slice(0, 180));
    err.status = r.status;
    throw err;
  }
  return j;
}
function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesToB64(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  return btoa(bin);
}
async function readNews(env) {
  const r = await fetch('https://raw.githubusercontent.com/' + PUB_REPO + '/' + PUB_BRANCH + '/news.json?cb=' + Date.now(), { headers: { 'user-agent': 'ezbet-admin-publish/1.0' } });
  if (!r.ok) throw new Error('مش قادر أقرأ news.json (' + r.status + ')');
  return { data: JSON.parse(await r.text()) };
}
/* كوميت واحد فيه كل الملفات — من غير تعارض نسخ */
async function commitAll(env, files, message, tries) {
  const left = (tries === undefined) ? 2 : tries;
  const ref = await ghApi(env, '/repos/' + PUB_REPO + '/git/ref/heads/' + PUB_BRANCH);
  const headSha = ref.object.sha;
  const head = await ghApi(env, '/repos/' + PUB_REPO + '/git/commits/' + headSha);
  const tree = [];
  for (const f of files) {
    const blob = await ghApi(env, '/repos/' + PUB_REPO + '/git/blobs', {
      method: 'POST',
      body: { content: bytesToB64(f.bytes), encoding: 'base64' }
    });
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const newTree = await ghApi(env, '/repos/' + PUB_REPO + '/git/trees', {
    method: 'POST',
    body: { base_tree: head.tree.sha, tree: tree }
  });
  const commit = await ghApi(env, '/repos/' + PUB_REPO + '/git/commits', {
    method: 'POST',
    body: { message: message, tree: newTree.sha, parents: [headSha] }
  });
  try {
    await ghApi(env, '/repos/' + PUB_REPO + '/git/refs/heads/' + PUB_BRANCH, {
      method: 'PATCH',
      body: { sha: commit.sha, force: false }
    });
  } catch (e) {
    if (left > 1 && (e.status === 422 || e.status === 409)) return await commitAll(env, files, message, left - 1);
    throw e;
  }
  return { commit: commit.sha };
}
/* إشعار متابعي القسم بعد النشر */
async function pushStory(env, story, ov) {
  const key = env.ONESIGNAL_REST_KEY;
  if (!key) return 'no key';
  const sec = String(story.section || '');
  ov = ov || {};
  const head = String(ov.title || '').trim() || newsHead(story);
  const bodyTxt = String(ov.body || '').trim() || newsLead(story) || ('خبر جديد في ' + (SEC_LABEL[sec] || 'الموقع'));
  let icon = iconFor('news');
  const ic = String(ov.icon || '').trim();
  if (/^photo-[a-z0-9][a-z0-9-]*\.jpg$/.test(ic)) icon = SITE + '/' + ic;
  const payload = {
    app_id: APP_ID,
    headings: { ar: head.slice(0, 120), en: 'Ezbet Zaki' },
    contents: { ar: bodyTxt.slice(0, 200), en: 'New on the site' },
    chrome_web_icon: icon,
    web_push_topic: 'pub-' + String(story.id || ''),
    url: SITE + '/news-' + encodeURIComponent(String(story.id || '')) + '.html',
    priority: 10,
    ttl: 86400,
    filters: [{ field: 'tag', key: secTag(sec), relation: '=', value: '1' }]
  };
  const r = await fetch('https://api.onesignal.com/notifications?c=web', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Key ' + key },
    body: JSON.stringify(payload)
  });
  const t = await r.text();
  return r.status + ' ' + t.slice(0, 140);
}
async function adminPublish(req, env, u) {
  const key = String(env.PUBLISH_KEY || '');
  const parts = u.pathname.split('/').filter(Boolean);   /* admin / publish / <key> / <action?> */
  if (!key || parts.length < 3 || parts[2] !== key) return new Response('not found', { status: 404 });
  const action = parts[3] || '';
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: pubCors() });
  if (!env.GH_TOKEN) return pubJson({ ok: false, error: 'السيرفر مش متظبط (توكن جيت هاب ناقص).' }, 500);
  if (!env.ADMIN_PASS) return pubJson({ ok: false, error: 'السيرفر مش متظبط (كلمة السر ناقصة).' }, 503);
  const given = req.headers.get('x-admin-pass') || '';
  if (!safeEq(given, env.ADMIN_PASS)) return new Response('unauthorized', { status: 401, headers: pubCors({ 'content-type': 'text/plain; charset=utf-8' }) });

  if (action === 'ping') {
    try {
      const r = await ghApi(env, '/repos/' + PUB_REPO);
      return pubJson({ ok: true, repo: r.full_name, can_push: !!(r.permissions && r.permissions.push) });
    } catch (e) { return pubJson({ ok: false, error: String(e.message || e) }, 502); }
  }

  if (req.method !== 'POST') return pubJson({ ok: false, error: 'POST بس.' }, 405);
  let body;
  try { body = await req.json(); } catch (e) { return pubJson({ ok: false, error: 'الطلب مش JSON سليم.' }, 400); }

  const files = [];
  let total = 0;
  for (const f of (body.files || [])) {
    const path = String(f.path || '');
    if (!PUB_PATH_OK.test(path)) return pubJson({ ok: false, error: 'مسار ملف غير مسموح: ' + path }, 400);
    if (path === 'news.json') return pubJson({ ok: false, error: 'news.json بيتكتب من السيرفر بس.' }, 400);
    let bytes;
    try { bytes = b64ToBytes(String(f.b64 || '')); } catch (e) { return pubJson({ ok: false, error: 'صورة مش سليمة: ' + path }, 400); }
    if (!bytes.length) return pubJson({ ok: false, error: 'ملف فاضي: ' + path }, 400);
    if (bytes.length > PUB_MAX_FILE) return pubJson({ ok: false, error: 'الملف كبير أوي: ' + path }, 413);
    total += bytes.length;
    if (total > PUB_MAX_TOTAL) return pubJson({ ok: false, error: 'الطلب كله كبير أوي.' }, 413);
    files.push({ path: path, bytes: bytes });
  }

  try {
    if (body.deleteId) {
      const id = String(body.deleteId);
      if (!/^[a-z0-9][a-z0-9-]{2,80}$/.test(id)) return pubJson({ ok: false, error: 'معرّف غلط.' }, 400);
      const cur = await readNews(env);
      const before = (cur.data.stories || []).length;
      cur.data.stories = (cur.data.stories || []).filter(function (s) { return s.id !== id; });
      const removed = before - cur.data.stories.length;
      const del = [];
      const dir = await ghApi(env, '/repos/' + PUB_REPO + '/contents/?ref=' + PUB_BRANCH);
      for (const it of (dir || [])) {
        const n = it.name || '';
        if (it.type !== 'file') continue;
        if (n === 'news-' + id + '.html' || n.indexOf('photo-' + id) === 0 || n === 'cardicon-up-' + id + '.png' ||
            n === 'poster-' + id + '.jpg' || n === 'thumb-poster-' + id + '.jpg' || n === 'slide-poster-' + id + '.jpg') del.push(it.path);
      }
      const out = await commitAll(env, [{ path: 'news.json', bytes: new TextEncoder().encode(JSON.stringify(cur.data, null, 1)) }], 'مسح خبر: ' + id);
      for (const p of del) {
        try {
          const cur2 = await ghApi(env, '/repos/' + PUB_REPO + '/contents/' + encodeURI(p));
          await ghApi(env, '/repos/' + PUB_REPO + '/contents/' + encodeURI(p), { method: 'DELETE', body: { message: 'مسح ملفات الخبر: ' + id, sha: cur2.sha, branch: PUB_BRANCH } });
        } catch (e) {}
      }
      return pubJson({ ok: true, deleted: id, removed_stories: removed, files_removed: del.length, commit: out.commit });
    }

    const story = body.story;
    if (!story || typeof story !== 'object') return pubJson({ ok: false, error: 'مفيش خبر في الطلب.' }, 400);
    if (!/^[a-z0-9][a-z0-9-]{2,80}$/.test(String(story.id || ''))) return pubJson({ ok: false, error: 'معرّف الخبر غلط.' }, 400);
    if (!String(story.title || '').trim()) return pubJson({ ok: false, error: 'الخبر من غير عنوان.' }, 400);
    if (!Array.isArray(story.blocks) || !story.blocks.length) return pubJson({ ok: false, error: 'الخبر من غير نص.' }, 400);

    const cur = await readNews(env);
    cur.data.stories = cur.data.stories || [];
    if (cur.data.stories.some(function (s) { return s.id === story.id; })) return pubJson({ ok: false, error: 'الخبر ده موجود بالفعل.' }, 409);
    cur.data.stories.unshift(story);
    const all = files.concat([{ path: 'news.json', bytes: new TextEncoder().encode(JSON.stringify(cur.data, null, 1)) }]);
    const out = await commitAll(env, all, 'خبر جديد: ' + String(story.title).slice(0, 70));
    let push = 'skipped';
    if (body.test || story.test) push = 'test (متجاهل)';
    else if (!SEC_LABEL[String(story.section || '')]) push = 'skipped (قسم مش معروف)';
    else {
      try {
        push = await pushStory(env, story, body.push);
        try { await stPut('n:' + story.id, { at: Date.now(), res: String(push).slice(0, 120), admin: 1 }, 60 * 86400); } catch (e) {}
      } catch (e) { push = 'error: ' + String(e.message || e); }
    }
    return pubJson({ ok: true, id: story.id, commit: out.commit, url: PUB_ORIGIN + '/news-' + story.id + '.html', push: push, tag: secTag(String(story.section || '')) });
  } catch (e) {
    return pubJson({ ok: false, error: String(e.message || e) }, 502);
  }
}
/* build: v27-shop */
