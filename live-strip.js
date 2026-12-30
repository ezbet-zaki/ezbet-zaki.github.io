/* شريط الماتش المباشر في الصفحة الرئيسية — بيظهر بس لما الأهلي/الزمالك/بيراميدز/منتخب مصر بيلعبوا */
(function () {
  'use strict';
  var box = document.getElementById('ezlive');

  /* أسماء الفرق اللي ليها اسم تاني شهير — بنعرض الاسمين عشان محدش يتلخبط */
  var ALIAS = { 'بيراميدز': 'بيراميدز (الأهرام)' };
  function aliasName(n) {
    var k = String(n == null ? '' : n).trim();
    return ALIAS[k] || n;
  }

  var TARGETS = [
    { ar: 'الأهلي', keys: ['al ahly', 'ahly', 'الأهلي', 'الاهلي'] },
    { ar: 'الزمالك', keys: ['zamalek', 'الزمالك'] },
    { ar: 'منتخب مصر', keys: ['egypt', 'مصر'] }
  ];
  /* الدوريات المهمة بس اللي تظهر على الرئيسية (أي دوري تاني بيتشال) */
  /* [الاسم العربي, يظهر دايماً؟] — لو false تظهر بس لما يلعب فيها الأهلي/الزمالك/المنتخب */
  var LEAGUES = {
    'caf.champions': ['دوري أبطال أفريقيا', false],
    'caf.confed': ['كأس الكونفدرالية', false],
    'eng.1': ['الدوري الإنجليزي', true],
    'esp.1': ['الدوري الإسباني', true],
    'ita.1': ['الدوري الإيطالي', true],
    'ger.1': ['الدوري الألماني', true],
    'uefa.champions': ['دوري أبطال أوروبا', true]
  };
  /* من المسابقات الأفريقية: الدوري المصري وأبطال أفريقيا بس. الكونفدرالية تظهر
     لما يلعب فيها الأهلي أو الزمالك (قاعدة الفرق الثابتة فوق) */
  var CAF_IMPORTANT = ['الدوري المصري'];
  var FINAL_SHOW_MS = 30 * 60 * 1000;

  /* الأسماء العربية من خريطة الموقع (scoreboard.js) */
  var S = window.EZSports || {};
  function tr(n) { try { return S.teamAr ? S.teamAr(n) : n; } catch (e) { return n; } }
  function nmatch(a, b) {
    a = nk(a); b = nk(b);
    if (!a || !b) return false;
    if (a === b) return true;
    return a.indexOf(b) === 0 || b.indexOf(a) === 0;
  }

  function hit(name) {
    var s = String(name || '').toLowerCase();
    for (var i = 0; i < TARGETS.length; i++) {
      for (var k = 0; k < TARGETS[i].keys.length; k++) {
        if (s === TARGETS[i].keys[k] || s.indexOf(TARGETS[i].keys[k]) > -1) return TARGETS[i].ar;
      }
    }
    return '';
  }
  function ar(name) { return hit(name) || name || ''; }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function logo(url) {
    if (!url) return '';
    if (url.indexOf('//') === 0) url = 'https:' + url;
    return localLogo(url);
  }

  /* شعارات الفرق بقت متحمّلة على الموقع (logos/teams) — الروابط الخارجية بترجع صورة مكسورة */
  function localLogo(u) {
    if (!u) return '';
    var m = /\/Photos\/Team\/Medium\/(\d+)\.png/.exec(u);
    if (m) return 'logos/teams/fg-' + m[1] + '.png';
    m = /\/soccer\/500\/(\d+)\.png/.exec(u);
    if (m) return 'logos/teams/espn-' + m[1] + '.png';
    return u;
  }

  /* رابط المشاهدة: صفحة القناة الرسمية صاحبة الحق بس (مفيش ستريمر ولا تضمين بث) */
  /* رابط المشاهدة: صفحة القناة الرسمية صاحبة الحق بس (مفيش ستريمر ولا تضمين بث)
     جدول البث الرسمي لـ beIN هو الصفحة الوحيدة اللي بتقول الماتش على أنهي قناة وامتى.
     اتأكدت منه بنفسي: https://www.beinsports.com/ar-mena/جدول-البث (عنوان الصفحة «جدول البث - جدول المباريات»)
     صفحات المسابقات على beIN صفحات أخبار/فيديو مش مشاهدة، فمش بنستخدمها للزرار. */
  var BEIN_SCHEDULE = 'https://www.beinsports.com/ar-mena/%D8%AC%D8%AF%D9%88%D9%84-%D8%A7%D9%84%D8%A8%D8%AB';
  var WATCH = [
    { keys: ['الكونفدرالية', 'أبطال إفريقيا', 'ابطال افريقيا', 'كأس الاتحاد الأفريقي', 'كأس الأمم', 'أمم إفريقيا'],
      name: 'beIN SPORTS', url: BEIN_SCHEDULE },
    { keys: ['أبطال أوروبا', 'الدوري الأوروبي', 'المؤتمر', 'الإنجليزي', 'الإسباني', 'الإيطالي', 'الألماني', 'الفرنسي', 'التركي'],
      name: 'beIN SPORTS', url: BEIN_SCHEDULE },
    /* الدوري المصري: الناقل الرسمي أون سبورت (تأكدت من المصدر ٢٢ ديسمبر ٢٠٢٦) — بنروح لصفحة التطبيق الرسمي بتاعهم */
    { keys: ['الدوري المصري', 'الدورى المصرى'],
      name: 'أون سبورت', url: 'https://www.youtube.com/@ONSporteg/live' }
  ];

  function watchOf(comp) {
    var c = String(comp || '');
    if (!c) return null;
    for (var i = 0; i < WATCH.length; i++) {
      for (var k = 0; k < WATCH[i].keys.length; k++) {
        if (c.indexOf(WATCH[i].keys[k]) > -1) return WATCH[i];
      }
    }
    return null;
  }

  function initials(name) {
    var t = String(name || '').replace(/\u0640/g, '').replace(/\s+/g, ' ').trim();
    if (!t) return '؟';
    var w = t.split(' ');
    if (w.length > 1) return w[0].charAt(0) + w[1].charAt(0);
    return t.slice(0, 2);
  }
  function teamCell(name, url, score) {
    return '<span class="ezls__team"><span class="ezls__logo" aria-hidden="true">' + esc(initials(name)) + '</span>' +
      (url ? '<img class="ezls__img" src="' + esc(logo(url)) + '" alt="" loading="lazy">' : '') +
      '<span class="ezls__nm" dir="auto">' + esc(name) + '</span>' + (score || '') + '</span>';
  }

  /* كارت الماتش: شعار+اسم+زرار الفريق على كل جنب، النتيجة كبيرة في النص، وأزرار الماتش تحت */
  function cardHtml(m) {
    var live = m.state === 'in';
    var F = window.EZFollow;
    var payload = esc(JSON.stringify({ id: m.id, home: m.home, away: m.away, date: m.kickoff || '', comp: m.comp || '', homeLogo: m.homeLogo || '', awayLogo: m.awayLogo || '' }));
    var mOn = F ? F.hasMatch(m.id, { id: m.id, home: m.home, away: m.away, date: m.kickoff || '' }) : false;
    function side(name, url, link) {
      var on = (F && name) ? F.hasTeam(name) : false;
      return '<div class="ezls__side">' +
        '<a class="ezls__line" href="' + esc(link) + '">' +
          (url ? '<img class="ezls__img" src="' + esc(logo(url)) + '" data-remote="' + esc(url) + '" data-nm="' + esc(name) + '" alt="">' : '') +
          '<span class="ezls__nm" dir="auto">' + esc(aliasName(name)) + '</span>' +
        '</a>' +
        (on
          ? '<button type="button" class="ezls__fbtn ezls__fbtn--team ezls__fbtn--off" data-team-follow="' + esc(name) + '" data-force="off">إلغاء المتابعة</button>'
          : '<button type="button" class="ezls__fbtn ezls__fbtn--team" data-team-follow="' + esc(name) + '" data-off="متابعة">متابعة</button>') +
      '</div>';
    }
    var hasScore = m.state !== 'pre' && m.hs != null && m.hs !== '' && m.as != null && m.as !== '';
    /* النتيجة بتترسم من المكوّن الوحيد EZScore.pair — صاحب الأرض على اليمين دايماً */
    var scoreHtml = (window.EZScore && window.EZScore.pair)
      ? window.EZScore.pair(m.hs, m.as, { pre: !hasScore })
      : (hasScore
        ? '<b class="ezls__sc" dir="rtl"><span data-hs>' + esc(String(m.hs)) + '</span><i>:</i><span data-as>' + esc(String(m.as)) + '</span></b>'
        : '<b class="ezls__sc ezls__sc--pre" dir="rtl">—</b>');
    var mid = '<div class="ezls__mid">' +
      scoreHtml +
      (live
        ? '<span class="ezls__live"><i></i>مباشر<span class="ezls__min2" data-min data-min-fmt="inline">' +
            (function () {
              var v = String(m.clock || '').replace(/[\u2019']/g, '');
              var mm = memoMin(m.id);
              if (mm && (!v || parseInt(v, 10) < mm)) v = String(mm);
              return v ? ' · د' + esc(v) : '';
            })() + '</span></span>'
        : '<span class="ezls__ft">' + esc(m.state === 'post' ? 'انتهت' : (m.time || '—')) + '</span>') +
      '</div>';
    /* حسب حالة الماتش: المباشر بس اللي بيتفرج عليه، والماتش اللي خلص مابيتابعش،
       والماتش الجاي بيتابع بس ومفيش «شاهد الماتش» ولا «مباشر» */
    var post = m.state === 'post';
    /* الزرار بس لو فيه بث مباشر فعلي من الناقل الرسمي (بيتحدد وقت التحديث في caf.json) */
    var w = (live && m.watch && m.watch.url) ? m.watch : null;
    var foot = '';
    if (!post) {
      foot = '<button type="button" class="ezls__fbtn ezls__fbtn--match' + (mOn ? ' is-on' : '') + '" data-fav="' + payload + '" data-off="متابعة الماتش">' +
          (mOn ? 'متابَع ✓' : 'متابعة الماتش') + '</button>' +
        (w ? '<a class="ezls__watch" href="' + esc(w.url) + '" target="_blank" rel="noopener nofollow">مشاهدة الماتش</a>'
           : (live ? '<span class="ezls__nowatch">لا يوجد بث مباشر لهذا الماتش</span>' : '')) +
        (live ? '<button type="button" class="ezls__pin" data-pin="' + esc(JSON.stringify({
            id: m.id || '', home: m.home || '', away: m.away || '',
            hLogo: m.homeLogo || '', aLogo: m.awayLogo || '',
            hs: m.hs == null ? '' : String(m.hs), as: m.as == null ? '' : String(m.as),
            kick: m.kickoff || m.date || '', url: m.link || ('match.html?fg=' + (m.id || ''))
          })) + '">تثبيت النتيجة</button>' : '');
    }
    /* اليوم + المكان بخط صغير تحت الكارت (بيتبعتوا من صفحة الماتشات في تاب «القادمة») */
    var metaBits = [];
    if (m.date) {
      metaBits.push(esc(String(m.date)));
      if (m.venue) metaBits.push(esc(String(m.venue)));
    }
    var meta = metaBits.length ? '<div class="ezls__meta">' + metaBits.join(' · ') + '</div>' : '';
    return '<div class="ezls__card' + (live ? ' is-live' : '') + (post ? ' is-post' : '') + '" data-lid="' + esc(m.id || '') + '" data-kick="' + esc(m.kickoff || m.date || '') + '">' +
      side(m.home, m.homeLogo, m.link) +
      mid +
      side(m.away, m.awayLogo, m.link) +
      (foot ? '<div class="ezls__foot">' + foot + '</div>' : '') +
      meta +
    '</div>';
  }

  /* أي شعار مش موجود محليًا → بادج بحروف الفريق (مفيش صورة مكسورة ومفيش hotlink) */
  function fixLogos(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('img.ezls__img'), function (img) {
      function swap() {
        if (!img.parentNode || img.getAttribute('data-swapped')) return;
        var sp = document.createElement('span');
        sp.className = 'ezls__logo';
        sp.textContent = initials(img.getAttribute('data-nm') || '');
        img.parentNode.replaceChild(sp, img);
      }
      img.setAttribute('data-swapped', '');
      img.removeAttribute('data-swapped');
      img.addEventListener('error', swap);
      if (img.complete && img.naturalWidth === 0) swap();
    });
  }

  /* شبكة أمان: أي شعار كارت بيفشل تحميله (حتى لو اترسم من كود تاني) يتحول بادج بحروف الفريق */
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || (img.className || '').indexOf('ezls__img') < 0) return;
    if (!img.parentNode) return;
    var sp = document.createElement('span');
    sp.className = 'ezls__logo';
    sp.textContent = initials(img.getAttribute('data-nm') || '');
    img.parentNode.replaceChild(sp, img);
  }, true);

  /* شريط «مباشر الآن» بتاع الرئيسية/الرياضة: يظهر في تاب «النهاردة» بس —
     لو الزائر فاتح تاب تاني (انتهت/القادمة/متابعة) بيتشال خالص */
  function tabAllows() {
    var t = document.querySelector('.sb-tab.is-on[data-v]');
    if (!t) return true;
    return t.getAttribute('data-v') === 'today';
  }
  var lastList = [];
  function render(list) {
    if (!box) return;
    if (list) lastList = list;
    if (!tabAllows()) { box.innerHTML = ''; box.hidden = true; box.style.display = 'none'; return; }
    if (!list || !list.length) { box.innerHTML = ''; box.style.display = 'none'; return; }
    box.hidden = false;
    box.style.display = '';
    box.innerHTML = list.slice(0, 6).map(cardHtml).join('');
    fixLogos(box);
  }

  function jget(u) {
    return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  function fromEspn() {
    var d = new Date();
    var ymd = d.toISOString().slice(0, 10).replace(/-/g, '');
    var slugs = Object.keys(LEAGUES);
    return Promise.all(slugs.map(function (sl) {
      return jget('https://site.api.espn.com/apis/site/v2/sports/soccer/' + sl + '/scoreboard?dates=' + ymd);
    })).then(function (js) {
      var out = [];
      js.forEach(function (j, idx) {
        ((j && j.events) || []).forEach(function (ev) {
          var c = (ev.competitions || [])[0] || {};
          var comp = c.competitors || [];
          var h = comp.filter(function (x) { return x.homeAway === 'home'; })[0] || comp[0] || {};
          var a = comp.filter(function (x) { return x.homeAway === 'away'; })[0] || comp[1] || {};
          var hn = (h.team || {}).displayName || '', an = (a.team || {}).displayName || '';
          if (!hn || !an) return;
          var st = ((c.status || ev.status || {}).type || {});
          var state = st.state === 'in' ? 'in' : (st.state === 'post' ? 'post' : 'pre');
          if (state === 'pre') return;
          if (state === 'post') {
            var done = new Date(ev.date || c.date || 0).getTime() + 115 * 60000;
            if (!isFinite(done) || Date.now() - done > FINAL_SHOW_MS) return;
          }
          out.push({
            id: ev.id || '',
            state: state,
            hs: h.score == null ? '' : String(h.score),
            as: a.score == null ? '' : String(a.score),
            clock: (c.status || {}).displayClock || '',
            home: tr(hn), away: tr(an),
            kickoff: ev.date || c.date || '',
            homeId: (h.team || {}).id || '', awayId: (a.team || {}).id || '',
            comp: (LEAGUES[slugs[idx]] || [''])[0], important: (LEAGUES[slugs[idx]] || [])[1] !== false,
            link: 'match.html?id=' + encodeURIComponent(ev.id) + '&l=' + slugs[idx]
          });
        });
      });
      return out;
    });
  }

  function cafAll() {
    return jget('caf.json?t=' + Date.now()).then(function (j) {
      return ((j && j.matches) || []).map(function (m) {
        return { id: m.id, home: m.home, away: m.away, date: m.date, status: m.status,
                 hs: m.hs, as: m.as, minute: m.minute, homeLogo: m.homeLogo || '', awayLogo: m.awayLogo || '' };
      });
    }).catch(function () { return []; });
  }

  function fromCaf() {
    return jget('caf.json?t=' + Date.now()).then(function (j) {
      var out = [];
      ((j && j.matches) || []).forEach(function (m) {
        if (!hit(m.home) && !hit(m.away)) return;
        if (m.status === 'pre') return;
        if (m.status === 'post') {
          var done = new Date(m.date || 0).getTime() + 115 * 60000;
          if (!isFinite(done) || Date.now() - done > FINAL_SHOW_MS) return;
        }
        out.push({
          id: m.id || '',
          state: m.status === 'in' ? 'in' : 'post',
          hs: m.hs == null ? '' : String(m.hs), as: m.as == null ? '' : String(m.as),
          clock: '', home: m.home, away: m.away,   /* دقيقة فيل جول = الشوط الحالي، فمش بنستخدمها */
          homeLogo: m.homeLogo || '', awayLogo: m.awayLogo || '',
          kickoff: m.date || '',
          link: 'match.html?fg=' + encodeURIComponent(m.id)
        });
      });
      return out;
    });
  }

  function seenKey(m) { return (m.home + '|' + m.away); }

  /* مفتاح موحّد للماتش: اسمين + وقت متقرّب لـ10 دقايق — عشان نفس الماتش ما يتكررش
     لو جه من مصدرين مختلفين أو من نفس المصدر بإدخالين */
  function nk(s) {
    return String(s || '').toLowerCase()
      .replace(/[\u0640\u064b-\u0652]/g, '')
      .replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/\u0649/g, '\u064a')
      .replace(/\u0629/g, '\u0647')
      .replace(/\s+/g, ' ').trim();
  }
  function matchKey(m) {
    var t = new Date(m.kickoff || m.date || 0).getTime();
    var bucket = isFinite(t) ? Math.round(t / 600000) : 0;
    return nk(m.home) + '>' + nk(m.away) + '@' + bucket;
  }

  function tick() {
    Promise.all([fromEspn(), cafAll()]).then(function (r) {
      var espn = r[0] || [], caf = r[1] || [];

      /* ١) نفس ماتش ESPN ممكن يرجع من أكتر من مسابقة (caf.champions و all) —
         بنشيل التكرار بالـid بتاع الحدث */
      /* الدوريات اللي مش «مهمة» (زي الكونفدرالية) تظهر بس بماتشات فرقنا */
      espn = espn.filter(function (m) { return m.important || hit(m.home) || hit(m.away); });

      var byId = {};
      espn = espn.filter(function (m) {
        var k = m.id ? ('id:' + m.id) : matchKey(m);
        if (byId[k]) return false;
        byId[k] = 1;
        return true;
      });

      /* ٢) الأسماء العربية والشعارات من فيل جول لنفس الماتش (أقرب وقت، وكل ماتش
         من فيل جول بيتستخدم مرة واحدة) */
      var used = {};
      espn.forEach(function (m) {
        var t = new Date(m.kickoff).getTime();
        if (!isFinite(t)) return;
        var best = -1, bestD = 1e9;
        caf.forEach(function (c, i) {
          if (used[i]) return;
          var tc = new Date(c.date).getTime();
          if (!isFinite(tc)) return;
          var d = Math.abs(tc - t);
          if (d > 60 * 60000) return;
          /* لازم نفس الفريقين — وإلا هيتسمى الماتش باسم ماتش تاني في نفس التوقيت */
          var same = (nmatch(c.home, m.home) && nmatch(c.away, m.away)) ||
                     (nmatch(c.home, m.away) && nmatch(c.away, m.home));
          if (!same) return;
          if (d < bestD) { bestD = d; best = i; }
        });
        if (best > -1) {
          used[best] = 1;
          var c2 = caf[best];
          m.home = c2.home; m.away = c2.away;
          m.homeLogo = c2.homeLogo || ''; m.awayLogo = c2.awayLogo || '';
        }
      });

      var list = espn.slice();
      caf.forEach(function (m, i) {
        if (used[i]) return;
        if (m.status === 'pre') return;
        if (m.status === 'post') {
          var done = new Date(m.date || 0).getTime() + 115 * 60000;
          if (!isFinite(done) || Date.now() - done > FINAL_SHOW_MS) return;
        }
        if (!m.home || !m.away) return;
        if (!hit(m.home) && !hit(m.away) && CAF_IMPORTANT.indexOf(String(m.comp || '')) === -1) return;
        list.push({
          id: m.id || '',
          state: m.status === 'in' ? 'in' : 'post',
          hs: m.hs == null ? '' : String(m.hs), as: m.as == null ? '' : String(m.as),
          clock: m.status === 'in' ? (m.minute || '') : '', home: m.home, away: m.away,
          homeLogo: m.homeLogo, awayLogo: m.awayLogo, kickoff: m.date,
          link: 'match.html?fg=' + encodeURIComponent(m.id)
        });
      });

      /* الأسماء العربية: بنترجم الإنجليزي بالخريطة المعتمدة، وممنوع أي اسم إنجليزي
         يظهر للزائر — اللي مالوش اسم عربي بيتشال */
      /* الماتشات المنتهية تخرج من بلوك المباشر أول ما تخلص */
      list = list.filter(function (m) { return m.state === 'in'; });

      var latin = /[A-Za-z]/;
      list.forEach(function (m) {
        if (!m.comp) m.comp = '';
      });
      list = list.filter(function (m) { return !latin.test(m.home || '') && !latin.test(m.away || ''); });

      /* ٣) فلتر أخير للتكرار: نفس الاسمين ونفس الوقت = كارت واحد */
      var seen = {};
      list = list.filter(function (m) {
        var k = matchKey(m);
        if (seen[k]) return false;
        seen[k] = 1;
        return true;
      });

      /* ماتشات فرقنا الأول، بعدين المباشر، بعدين الأقرب في الوقت */
      function prio(m) { return (hit(m.home) || hit(m.away)) ? 0 : 1; }
      list.sort(function (a, b) {
        var d = prio(a) - prio(b);
        if (d) return d;
        d = (a.state === 'in' ? 0 : 1) - (b.state === 'in' ? 0 : 1);
        if (d) return d;
        return new Date(a.kickoff || 0) - new Date(b.kickoff || 0);
      });
      render(list);
    }).catch(function () {});
  }


  /* ---------- تحديث لحظي: كل ٤٥ ثانية طول ما فيه ماتش مباشر ---------- */
  var LIVE_URL = 'https://ezbet-push.yf41439.workers.dev/live';
  var liveTimer = null;
  function memoMin(id) {
    var v = 0;
    try { v = parseInt(localStorage.getItem('ezmin:' + id) || '0', 10) || 0; } catch (e) {}
    try {
      var s2 = parseInt(sessionStorage.getItem('ezmin:' + id) || '0', 10) || 0;
      if (s2 > v) v = s2;
    } catch (e) {}
    return v;
  }
  function setMemoMin(id, v) {
    if (!v) return;
    try {
      var cur = memoMin(id);
      if (v > cur) { localStorage.setItem('ezmin:' + id, String(v)); sessionStorage.setItem('ezmin:' + id, String(v)); }
    } catch (e) {}
  }

  /* الدقيقة ماتنقصش أبدًا: بنسجّل آخر رقم لكل ماتش، وبنرفض أي رد أقدم */
  var liveSeen = {}, lastFeedAt = 0;
  function applyLive(payload) {
    var list = (payload && payload.matches) ? payload.matches : (payload || []);
    var at = (payload && payload.at) ? payload.at : Date.now();
    if (at < lastFeedAt) return;      /* رد أقدم من اللي اتعرض — بيتشال */
    lastFeedAt = at;
    var by = {};
    (list || []).forEach(function (m) { if (m && m.id) by[m.id] = m; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lid]'), function (box) {
      var id = box.getAttribute('data-lid');
      var m = by[id];
      if (!m) return;
      var seen = liveSeen[id] || { min: null, at: 0 };
      var hs = box.querySelector('[data-hs]'), as = box.querySelector('[data-as]'), mn = box.querySelector('[data-min]');
      if (hs && m.hs !== '' && m.hs != null && hs.textContent !== arNum(m.hs)) hs.textContent = arNum(m.hs);
      if (as && m.as !== '' && m.as != null && as.textContent !== arNum(m.as)) as.textContent = arNum(m.as);
      if (m.state === 'post') {
        /* الماتش خلص وهو على الشاشة: نشيل زرار المتابعة ولينك المشاهدة،
           ونبدّل شارة «مباشر» بـ«انتهت» — ممنوع يفضل أي كنترول لايف */
        box.classList.remove('is-live');
        box.classList.add('is-post');
        var lv = box.querySelector('.ezls__live');
        if (lv && lv.parentNode) {
          var ft = document.createElement('span');
          ft.className = 'ezls__ft';
          ft.textContent = 'انتهت';
          lv.parentNode.replaceChild(ft, lv);
        }
        var foot0 = box.querySelector('.ezls__foot');
        if (foot0 && foot0.parentNode) foot0.parentNode.removeChild(foot0);
      } else if (m.state === 'in') {
        box.classList.add('is-live');
        box.classList.remove('is-post');
        var ft2 = box.querySelector('.ezls__ft');
        if (ft2 && ft2.parentNode) {
          var lv2 = document.createElement('span');
          lv2.className = 'ezls__live';
          lv2.innerHTML = '<i></i>مباشر<span class="ezls__min2" data-min data-min-fmt="inline"></span>';
          ft2.parentNode.replaceChild(lv2, ft2);
        }
      }
      if (m.state === 'in' && m.minute) {
        var num = parseInt(String(m.minute).replace(/[^0-9]/g, ''), 10);
        if (isFinite(num)) {
          /* ممنوع الرقم ينزل: بنقارن باللي على الشاشة وباللي محفوظ من الريفريش اللي فات */
          var remembered = memoMin(id);
          if (seen.min != null && num < seen.min) num = seen.min;
          if (remembered && num < remembered) num = remembered;
          if (at >= (seen.at || 0)) { seen.min = num; seen.at = at; liveSeen[id] = seen; }
          setMemoMin(id, num);
        }
        if (mn) {
          var bdi = mn.querySelector('bdi');
          var inline = mn.getAttribute('data-min-fmt') === 'inline';
          var want = inline ? (' · د' + num) : ('د ' + num);
          if (bdi) { if (bdi.textContent !== String(num)) bdi.textContent = num; }
          else if (mn.textContent !== want) mn.textContent = want;
        }
      }
    });
  }

  /* عدّاد الدقيقة اللحظي: بيتحسب من وقت انطلاق الماتش كل ثانية،
     بيتوقف عند 45 في الاستراحة، وبياخد أقصى قيمة بين المحسوب واللي جاي من الفيد */
  function minuteFromKick(kickIso) {
    var t0 = Date.parse(kickIso || '');
    if (!isFinite(t0)) return null;
    var el = Math.floor((Date.now() - t0) / 60000);
    if (el < 0) return null;
    if (el <= 45) return el;                 /* الشوط الأول */
    if (el < 60) return 45;                  /* استراحة */
    return el - 15;                          /* الشوط التاني (بعد خصم الـ15 دقيقة) */
  }
  function tickMinutes() {
    var cards = document.querySelectorAll('.ezls__card.is-live[data-kick]');
    Array.prototype.forEach.call(cards, function (card) {
      var mn = card.querySelector('[data-min]');
      if (!mn) return;
      var kick = card.getAttribute('data-kick') || '';
      var computed = minuteFromKick(kick);
      var shown = parseInt(String(mn.textContent || '').replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }).replace(/[^0-9]/g, ''), 10);
      var feed = isFinite(shown) ? shown : 0;
      var best;
      if (isFinite(feed) && feed > 0) best = (computed != null && computed >= feed && computed - feed <= 5) ? computed : feed;
      else best = computed == null ? feed : computed;
      if (!best) return;
      var bdi = mn.querySelector('bdi');
      var inline = mn.getAttribute('data-min-fmt') === 'inline';
      if (bdi) { if (bdi.textContent !== arNum(best)) bdi.textContent = arNum(best); }
      else {
        var want = inline ? (' · د' + best) : ('د ' + best);
        if (mn.textContent !== want) mn.textContent = want;
      }
    });
  }
  setInterval(tickMinutes, 1000);

  function scheduleLive() {
    clearTimeout(liveTimer);
    var liveOnPage = !!(document.querySelector('.ezls__card.is-live') || document.querySelector('.mp__board.is-live') || document.querySelector('[data-live="1"]'));
    /* ١٠ ثواني طول ما فيه ماتش مباشر على الصفحة، ودقيقتين لو مفيش */
    liveTimer = setTimeout(pollLive, liveOnPage ? 10000 : 120000);
  }
  var liveTicks = 0;
  function pollLive() {
    liveTicks++;
    /* مع كل سحبة (١٠ ثواني) نحدّث أحداث صفحة الماتش كمان */
    if (typeof window.__ezEventsRefresh === 'function') {
      try { window.__ezEventsRefresh(); } catch (e) {}
    }
    fetch(LIVE_URL + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.matches) applyLive(j);
        if (j && j.cool) { clearTimeout(liveTimer); liveTimer = setTimeout(pollLive, 30000); return true; }
        return false;
      })
      .catch(function () { return false; })
      .then(function (slowed) { if (!slowed) scheduleLive(); });
  }
  /* تغيير تاب الماتشات: نعيد رسم الشريط حسب التاب */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('.sb-tab') : null;
    if (!t) return;
    setTimeout(function () { if (typeof window.EZLS.render === 'function') window.EZLS.render(lastList); }, 250);
  }, true);

  window.EZLS = window.EZLS || {};
  window.EZLS.pollLive = pollLive;
  window.EZLS.scheduleLive = scheduleLive;
  /* أول سحب بعد ٥ ثواني (الكروت بتكون لسه بترسم)، وبعدها كل ١٠ ثواني لو فيه مباشر */
  function kick() { clearTimeout(liveTimer); liveTimer = setTimeout(pollLive, 5000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kick);
  else kick();

  window.EZLS = Object.assign(window.EZLS || {}, { render: render, card: cardHtml, fixLogos: fixLogos, watchOf: watchOf });
  if (box) { tick(); setInterval(tick, 60000); }

  /* ================== تثبيت النتيجة: شريحة عائمة جوه الموقع ================== */
  var PIN_KEY = 'ezpin:v1';
  var PIN = null, pinBox = null, pinTimer = null, pinFetchAt = 0;

  function pinLoad() {
    try { PIN = JSON.parse(localStorage.getItem(PIN_KEY) || 'null'); } catch (e) { PIN = null; }
    if (PIN && !PIN.id) PIN = null;
  }
  function pinSave() {
    try { if (PIN) localStorage.setItem(PIN_KEY, JSON.stringify(PIN)); else localStorage.removeItem(PIN_KEY); } catch (e) {}
  }
  function arNum(v) { return String(v == null ? '' : v).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); }); }

  function pinEl() {
    if (pinBox) return pinBox;
    pinBox = document.createElement('div');
    pinBox.className = 'ezpin';
    pinBox.setAttribute('role', 'status');
    pinBox.setAttribute('aria-live', 'polite');
    pinBox.innerHTML =
      '<a class="ezpin__body" href="#">' +
        '<img class="ezpin__lg" data-h alt="" src="">' +
        '<span class="ezpin__mid">' +
          '<span class="ezpin__min" data-pmin>مباشر</span>' +
          '<b class="ezpin__sc" dir="rtl"><span data-ph>0</span><i>:</i><span data-pa>0</span></b>' +
        '</span>' +
        '<img class="ezpin__lg" data-a alt="" src="">' +
      '</a>' +
      '<button type="button" class="ezpin__x" aria-label="إغلاق">×</button>';
    document.body.appendChild(pinBox);

    var body = pinBox.querySelector('.ezpin__body');
    body.addEventListener('click', function (e) {
      if (PIN && PIN.url) { e.preventDefault(); location.href = PIN.url; }
    });
    pinBox.querySelector('.ezpin__x').addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      PIN = null; pinSave(); pinHide();
    });
    /* السحب */
    var drag = null;
    pinBox.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.ezpin__x')) return;
      var r = pinBox.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height };
      pinBox.classList.add('is-drag');
      try { pinBox.setPointerCapture(e.pointerId); } catch (x) {}
    });
    pinBox.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var x = Math.max(6, Math.min(window.innerWidth - drag.w - 6, e.clientX - drag.dx));
      var y = Math.max(6, Math.min(window.innerHeight - drag.h - 6, e.clientY - drag.dy));
      pinBox.style.left = x + 'px';
      pinBox.style.top = y + 'px';
      pinBox.style.right = 'auto';
      pinBox.style.bottom = 'auto';
    });
    pinBox.addEventListener('pointerup', function () {
      if (!drag) return;
      drag = null; pinBox.classList.remove('is-drag');
      try {
        localStorage.setItem(PIN_KEY + ':pos', JSON.stringify({ left: pinBox.style.left, top: pinBox.style.top }));
      } catch (e) {}
    });
    return pinBox;
  }

  function pinRender() {
    if (!PIN) { pinHide(); return; }
    var el = pinEl();
    el.style.display = 'flex';
    var h = el.querySelector('[data-h]'), a = el.querySelector('[data-a]');
    /* شعارات الموقع نفسها (مش لينكات فيل جول الخارجية اللي بترجع مكسورة) */
    var hSrc = pipLogoSrc(PIN.hLogo), aSrc = pipLogoSrc(PIN.aLogo);
    if (h.getAttribute('src') !== hSrc) h.src = hSrc;
    if (a.getAttribute('src') !== aSrc) a.src = aSrc;
    h.style.visibility = hSrc ? 'visible' : 'hidden';
    a.style.visibility = aSrc ? 'visible' : 'hidden';
    el.querySelector('[data-ph]').textContent = arNum(PIN.hs === '' ? '0' : PIN.hs);
    el.querySelector('[data-pa]').textContent = arNum(PIN.as === '' ? '0' : PIN.as);
    var b = el.querySelector('.ezpin__body');
    if (b) b.setAttribute('href', PIN.url || '#');
    pinTick();
  }
  function pinHide() {
    if (pinBox) pinBox.style.display = 'none';
    if (pinTimer) { clearInterval(pinTimer); pinTimer = null; }
  }

  /* الدقيقة بتتحدث كل ثانية من نفس منطق الكروت، والنتيجة من caf.json كل دقيقة */
  function pinTick() {
    if (!PIN) return;
    var el = pinBox; if (!el) return;
    var mn = el.querySelector('[data-pmin]');
    if (PIN.state === 'post') { if (mn) mn.textContent = 'انتهت'; return; }
    if (mn) mn.textContent = pinMinuteText() || 'مباشر';
  }
  function pinApply(m) {
    if (!PIN || !m) return;
    PIN.hs = m.hs == null ? '' : String(m.hs);
    PIN.as = m.as == null ? '' : String(m.as);
    PIN.state = (m.status || m.state) === 'post' ? 'post' : (((m.status || m.state) === 'in') ? 'in' : 'pre');
    PIN.feedMin = m.minute == null ? '' : String(m.minute);
    PIN.feedAt = Date.now();
    if (m.home) PIN.home = m.home;
    if (m.away) PIN.away = m.away;
    if (m.homeLogo) PIN.hLogo = m.homeLogo;
    if (m.awayLogo) PIN.aLogo = m.awayLogo;
    if (m.date || m.kickoff) PIN.kick = m.kick || m.date || m.kickoff;
    pinSave(); pinRender();
  }
  function pinRefresh() {
    if (!PIN) return;
    if (Date.now() - pinFetchAt < 15000) return;
    pinFetchAt = Date.now();
    /* الفيد اللحظي بتاع الوركر أول (نفس مصدر صفحة الماتشات) — ولو وقع نرجع لملف الموقع */
    fetch(LIVE_URL + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var m = j && (j.matches || []).filter(function (x) { return x.id === PIN.id; })[0];
        if (m) { pinApply(m); return true; }
        return false;
      })
      .catch(function () { return false; })
      .then(function (done) {
        if (done) return;
        jget('caf.json?t=' + Date.now()).then(function (j) {
          var m = j && (j.matches || []).filter(function (x) { return x.id === PIN.id; })[0];
          if (m) pinApply(m);
        });
      });
  }

  /* محاولة Picture-in-Picture: canvas → captureStream → video → requestPictureInPicture
     (شغال على كروم الديسكتوب. لو المتصفح رفض، بنسيب الشريحة جوه الصفحة بس) */
  var pipCanvas = null, pipVideo = null, pipTimer = null, pipOn = false, pipImgs = {};

  /* شعار الفريق: بنستخدم نسخة الموقع (logos/teams/fg-<id>.png) عشان تبقى من نفس الأصل
     (لو حمّلنا صورة من موقع تاني الكانفس يتلوّث وcaptureStream بيرفض) */
  function pipLogoSrc(u) {
    var t = String(u || '');
    if (!t) return '';
    var m = t.match(/(\d+)\.png/i);
    var src = m ? ('logos/teams/fg-' + m[1] + '.png') : t;
    if (/^https?:/i.test(src) && src.indexOf(location.origin) !== 0) return '';
    return src;
  }
  function pipLogoImg(u) {
    var src = pipLogoSrc(u);
    if (!src) return null;
    var im = pipImgs[src];
    if (!im) {
      im = new Image();
      im.crossOrigin = 'anonymous';
      im.src = src;
      pipImgs[src] = im;
      return null;
    }
    return (im.complete && im.naturalWidth) ? im : null;
  }
  function pipRound(x, W, H, r) {
    if (x.roundRect) { x.beginPath(); x.roundRect(0, 0, W, H, r); return; }
    x.beginPath();
    x.moveTo(r, 0); x.lineTo(W - r, 0); x.quadraticCurveTo(W, 0, W, r);
    x.lineTo(W, H - r); x.quadraticCurveTo(W, H, W - r, H);
    x.lineTo(r, H); x.quadraticCurveTo(0, H, 0, H - r);
    x.lineTo(0, r); x.quadraticCurveTo(0, 0, r, 0);
    x.closePath();
  }
  function pipCircle(x, im, cx, cy, r) {
    x.save();
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip();
    x.fillStyle = '#ffffff'; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (im) {
      var side = Math.min(im.naturalWidth, im.naturalHeight);
      x.drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2, side, side,
        cx - r + 3, cy - r + 3, (r - 3) * 2, (r - 3) * 2);
    }
    x.restore();
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2);
    x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.35)'; x.stroke();
  }

  /* نفس شكل الشريط اللي جوه الصفحة: شريط رفيع مدوّر، شعارين على الطرفين، النتيجة في النص،
     الدقيقة، وعلامة × صغيرة — عشان النافذة العائمة بره الصفحة تبقى بنفس التصميم */
  function pipDraw() {
    if (!pipCanvas || !PIN) return;
    var c = pipCanvas, x = c.getContext('2d'), W = c.width, H = c.height, mid = H / 2;
    /* الكانفس كله كحلي — أي جزء فاضي في الفيديو بيطلع أبيض على أندرويد، فمفيش فاضي خالص */
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#0b1c33'; x.fillRect(0, 0, W, H);
    try { x.direction = 'ltr'; } catch (e) {}

    var hs = (PIN.hs === '' || PIN.hs == null) ? '0' : String(PIN.hs);
    var as = (PIN.as === '' || PIN.as == null) ? '0' : String(PIN.as);
    var mn = PIN.state === 'post' ? 'انتهت' : (pinMinuteText() || 'مباشر');
    /* أندرويد بيفرض مقاس أدنى للنافذة (حوالي ٢:١) وبيتمدّد الفيديو جواها — فبنرسم بنفس النسبة
       عشان الشكل مايتشوّهش (ده اللي كان بيعمل البيضاوي الممدود) */
    var r = Math.round(H * 0.24), cx1 = Math.round(H * 0.40) + 8, cx2 = W - cx1;

    /* شعار الضيف شمال، وشعار صاحب الأرض يمين */
    pipCircle(x, pipLogoImg(PIN.aLogo), cx1, mid, r);
    pipCircle(x, pipLogoImg(PIN.hLogo), cx2, mid, r);

    /* × صغير على الطرف (شكل بس — القفل الفعلي من زر النظام) */
    x.fillStyle = '#c9d6e6'; x.font = 'bold ' + Math.round(H * 0.14) + 'px system-ui, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('×', cx1 + r + Math.round(H * 0.30), Math.round(H * 0.18));

    /* الدقيقة فوق، والنتيجة تحتها في النص */
    x.fillStyle = '#ffd76a'; x.font = 'bold ' + Math.round(H * 0.15) + 'px system-ui, sans-serif';
    try { x.direction = 'rtl'; } catch (e) {}
    x.fillText(mn, W / 2, Math.round(mid - H * 0.17));
    try { x.direction = 'ltr'; } catch (e) {}
    x.fillStyle = '#ffffff'; x.font = 'bold ' + Math.round(H * 0.30) + 'px system-ui, sans-serif';
    x.fillText(as + ' - ' + hs, W / 2, Math.round(mid + H * 0.16));
  }
  function pinMinuteText() {
    /* الدقيقة: فيد /live هو الأصل طالما حديث (أقل من ٣ دقايق). لو الفيد واقف أو متأخر
       بنحسبها من وقت انطلاق الماتش عشان ما تتجمّدش على رقم قديم */
    var computed = minuteFromKick(PIN.kick);
    var feed = parseInt(String(PIN.feedMin || '').replace(/[^0-9]/g, ''), 10);
    var fresh = PIN.feedAt && (Date.now() - PIN.feedAt) < 180000;
    var best;
    if (isFinite(feed) && feed > 0 && fresh) {
      best = (computed != null && computed >= feed && computed - feed <= 3) ? computed : feed;
    } else if (computed != null) {
      best = computed;
    } else {
      best = (isFinite(feed) && feed > 0) ? feed : 0;
    }
    return best ? ('د ' + best) : '';
  }
  function tryPip() {
    if (!('pictureInPictureEnabled' in document) || !document.pictureInPictureEnabled) return false;
    if (typeof HTMLVideoElement.prototype.requestPictureInPicture !== 'function') return false;
    if (!HTMLCanvasElement.prototype.captureStream) return false;
    try {
      if (!pipCanvas) { pipCanvas = document.createElement('canvas'); pipCanvas.width = 1200; pipCanvas.height = 200; }
      if (!pipVideo) {
        pipVideo = document.createElement('video');
        pipVideo.muted = true; pipVideo.playsInline = true;
        pipVideo.setAttribute('playsinline', '');
        pipVideo.style.position = 'fixed'; pipVideo.style.width = '1px'; pipVideo.style.height = '1px';
        pipVideo.style.opacity = '0'; pipVideo.style.pointerEvents = 'none';
        pipVideo.width = 1200; pipVideo.height = 200;
        document.body.appendChild(pipVideo);
      }
      pipDraw();
      pipVideo.srcObject = pipCanvas.captureStream(4);
      var pr = pipVideo.play();
      var go = function () {
        pipVideo.addEventListener('leavepictureinpicture', function () { pipOn = false; if (pipTimer) { clearInterval(pipTimer); pipTimer = null; } });
        pipVideo.requestPictureInPicture().then(function () {
          pipOn = true;
          if (pipTimer) clearInterval(pipTimer);
          pipTimer = setInterval(pipDraw, 1000);
        }).catch(function () { pipOn = false; });
      };
      if (pr && pr.then) pr.then(go).catch(function () { go(); });
      else go();
      return true;
    } catch (e) { return false; }
  }

  function pinStart(data) {
    PIN = { id: data.id, home: data.home, away: data.away, hLogo: data.hLogo, aLogo: data.aLogo,
            hs: data.hs, as: data.as, kick: data.kick, url: data.url, state: 'in', feedMin: '', feedAt: 0 };
    pinSave();
    pinRender();
    /* نافذة عائمة بره الصفحة (صورة في صورة) — الإطار بتاع أندرويد، والرسم جواه شريطنا */
    try { tryPip(); } catch (e) {}
    if (pinTimer) clearInterval(pinTimer);
    pinTimer = setInterval(function () { pinTick(); pinRefresh(); }, 1000);
  }

  /* الزرار في الكروت وصفحة الماتش */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-pin]') : null;
    if (!b) return;
    e.preventDefault();
    try { pinStart(JSON.parse(b.getAttribute('data-pin'))); } catch (x) {}
  });

  pinLoad();
  if (PIN) {
    try {
      var pos = JSON.parse(localStorage.getItem(PIN_KEY + ':pos') || 'null');
      if (pos && pos.left && pos.top) {
        var el0 = pinEl();
        el0.style.left = pos.left; el0.style.top = pos.top;
        el0.style.right = 'auto'; el0.style.bottom = 'auto';
      }
    } catch (e) {}
    pinRender();
    pinTimer = setInterval(function () { pinTick(); pinRefresh(); }, 1000);
  }
  window.EZPin = { pin: pinStart, clear: function () { PIN = null; pinSave(); pinHide(); } };
})();
