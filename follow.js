/* المتابعة: فرق وماتشات محفوظة في المتصفح + تفعيل الإشعارات (service worker) */
(function () {
  'use strict';
  var KEY = 'ezfollow';
  var S = window.EZSports || {};
  var timeAr = S.timeAr || function (d) { try { return new Date(d).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }); } catch (e) { return ''; } };
  var dateAr = S.dateAr || function (d) { try { return new Date(d).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }); } catch (e) { return ''; } };

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* مفيش متابعات افتراضية: كل جهاز/مشترك بيبدأ من غير متابعات،
     وزياد كان طلب الأهلي والزمالك افتراضي زمان — لكن ده كان بيخلي أي جهاز
     جديد يبان كأنه متابع نفس حاجة الجهاز التاني */
  var DEFAULT_TEAMS = [];
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && d.teams && d.matches) {
        if (!d.sections) d.sections = [];
        if (!d.areas) d.areas = [];
        return d;
      }
    } catch (e) {}
    return { teams: DEFAULT_TEAMS.slice(), matches: [], sections: [], areas: [] };
  }
  /* أقسام الموقع ومناطق الطقس: المفتاح إنجليزي ثابت (بيتبني منه وسم الإشعارات)
     والاسم العربي للعرض بس */
  var SEC_LABEL = { ezba: 'أخبار العزبة', sherbin: 'أخبار شربين', dakahlia: 'أخبار الدقهلية',
    accidents: 'الحوادث', sports: 'الرياضة', variety: 'المنوعات', damietta: 'أخبار دمياط', education: 'تعليم' };
  var AREA_LABEL = { ezba: 'عزبة زكي', kafr: 'كفر الترعة الجديد', sherbin: 'شربين', mansoura: 'المنصورة',
    damietta: 'دمياط', portsaid: 'بورسعيد', cairo: 'القاهرة', delta: 'الدلتا' };
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  function norm(s) { return String(s || '').replace(/[\u0640\u064b-\u0652]/g, '').replace(/\s+/g, ' ').trim(); }
  /* مطابقة اسم الفريق: دقيقة — توحيد شكل الحروف بس، وبعدها مساواة كاملة
     (ممنوع «الأهلي» يتطابق مع «الأهلي طرابلس» أو «البنك الأهلي») */
  function canon(x) {
    return norm(x)
      .replace(/[\u0623\u0625\u0622]/g, '\u0627')   // أ إ آ → ا
      .replace(/\u0649/g, '\u064a')                    // ى → ي
      .replace(/\u0629/g, '\u0647')                    // ة → ه
      .replace(/\s+/g, ' ')
      .trim();
  }
  /* أسماء معروفة لنفس الفريق (الاسم الرسمي + الاختصار الشائع) */
  var ALIASES = [
    ['النادي الاهلي', 'الاهلي', 'اهلي'],
    ['الزمالك', 'نادي الزمالك', 'زمالك'],
    ['بيراميدز', 'نادي بيراميدز'],
    ['الاسماعيلي', 'النادي الاسماعيلي', 'الاسماعيلى'],
    ['المصري', 'المصري البورسعيدي'],
    ['سموحه', 'نادي سموحه'],
    ['الاتحاد السكندري', 'الاتحاد'],
    ['الاهلي طرابلس', 'اهلي طرابلس'],
    ['البنك الاهلي', 'البنك الاهلي المصري'],
    ['فيوتشر', 'مودرن فيوتشر', 'مودرن سبورت'],
    ['منتخب مصر', 'مصر']
  ];
  var CANON_ALIASES = ALIASES.map(function (g) { return g.map(canon); });
  function aliasGroup(c) {
    for (var i = 0; i < CANON_ALIASES.length; i++) {
      if (CANON_ALIASES[i].indexOf(c) > -1) return i;
    }
    return -1;
  }
  function same(a, b) {
    var x = canon(a), y = canon(b);
    if (!x || !y) return false;
    if (x === y) return true;
    var gx = aliasGroup(x), gy = aliasGroup(y);
    return gx > -1 && gx === gy;
  }


  /* وسم الفريق في OneSignal — نفس الحساب في سكربت الإرسال (Python) */
  function teamTag(name) {
    var s = norm(name).toLowerCase();
    var h = 0;
    for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) >>> 0; }
    return 'team_' + h.toString(36);
  }
  /* نفس الحساب لأي متابعة: sec_<hash> للأقسام و area_<hash> للمناطق */
  function tagOf(prefix, name) {
    var s = norm(name).toLowerCase();
    var h = 0;
    for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) >>> 0; }
    return prefix + '_' + h.toString(36);
  }
  function sectionTag(k) { return tagOf('sec', k); }
  function matchTag(id) { return tagOf('match', String(id || '')); }
  function areaTag(k) { return tagOf('area', k); }
  function osReady() {
    return new Promise(function (res) {
      if (window.OneSignal) return res(window.OneSignal);
      window.OneSignalDeferred = window.OneSignalDeferred || [];
      window.OneSignalDeferred.push(function (OS) { res(OS); });
      setTimeout(function () { res(window.OneSignal || null); }, 8000);
    });
  }
  /* مزامنة وسوم الفرق مع الاشتراك نفسه (الوسوم بتاعة كل مشترك/جهاز لوحده).
     بنقرأ الوسوم الحالية ونصلّح الفرق: نضيف المتابَع ونشيل اللي اتلغى.
     لو الاشتراك مش متصل، الحالة بتفضل محفوظة محليًا وهتتزامن أول ما يتصل. */

  /* تسجيل وسم على الاشتراك بشكل مضمون: بنستنى لحد ما الاشتراك يبقى optedIn
     وبعدها بنضيف الوسم ونتأكد إنه اتسجل فعلاً (مع إعادة محاولة) */
  function pushTag(key, val, tries) {
    tries = (tries === undefined) ? 16 : tries;
    return osReady().then(function (OS) {
      if (!OS || !OS.User) return false;
      var p = OS.User.PushSubscription;
      if (!p) return false;
      if (!p.optedIn && p.optIn) { try { p.optIn(); } catch (e) {} }
      var add = function () {
        try { OS.User.addTag(key, val || '1'); } catch (e) {}
        return new Promise(function (res) { setTimeout(res, 400); })
          .then(function () {
            var g = (OS.User.getTags ? Promise.resolve(OS.User.getTags()) : Promise.resolve({}));
            return g.catch(function () { return {}; }).then(function (tags) {
              if (tags && String(tags[key]) === String(val || '1')) return true;
              if (tries > 0) return pushTag(key, val, tries - 1);
              return false;
            });
          });
      };
      if (p.optedIn) return add();
      if (tries > 0) {
        return new Promise(function (res) { setTimeout(res, 600); }).then(function () { return pushTag(key, val, tries - 1); });
      }
      return add();
    }).catch(function () { return false; });
  }

  function syncTags() {
    osReady().then(function (OS) {
      if (!OS || !OS.User) return;
      var p = OS.User.PushSubscription;
      if (!p) return;
      /* لو الـ SDK لسه مش عامل opt-in، بنحاول نعمله ونكمل مزامنة الوسوم برضه —
         من غير كده الوسوم عمرها ما تتسجل والاشتراك يفضل من غير فرق/ماتشات */
      if (!p.optedIn) {
        try { if (p.optIn) p.optIn(); } catch (e) {}
        setTimeout(function () { try { syncTags(); } catch (e) {} }, 1500);
        return;
      }
      var d = api.data();
      var want = {};
      d.teams.forEach(function (t) { want[teamTag(t)] = '1'; });
      (d.sections || []).forEach(function (k) { want[sectionTag(k)] = '1'; });
      (d.areas || []).forEach(function (k) { want[areaTag(k)] = '1'; });
      (d.matches || []).forEach(function (m) { if (m && m.id) want[matchTag(m.id)] = '1'; });
      var known = [];
      try { known = JSON.parse(localStorage.getItem('ezfollow-tags') || '[]'); } catch (e) {}
      var reading = (OS.User.getTags ? Promise.resolve(OS.User.getTags()) : Promise.resolve({}));
      reading.catch(function () { return {}; }).then(function (tags) {
        var have = tags || {};
        var ops = [];
        Object.keys(want).forEach(function (k) {
          if (have[k] !== '1') ops.push(Promise.resolve(OS.User.addTag(k, '1')).catch(function () {}));
        });
        var toRemove = {};
        /* بنشيل بس الوسوم اللي كانت متسجلة عندنا قبل كده واتلغت — مش أي وسم مش في القايمة الحالية
           (عشان مايحصلش مسح جماعي لو الصفحة فتحت والبيانات لسه ماتحمّلتش) */
        known.forEach(function (k) { if (k && !want[k]) toRemove[k] = 1; });
        Object.keys(toRemove).forEach(function (k) {
          ops.push(Promise.resolve(OS.User.removeTag(k)).catch(function () {}));
        });
        return Promise.all(ops);
      }).then(function () {
        try { localStorage.setItem('ezfollow-tags', JSON.stringify(Object.keys(want))); } catch (e) {}
      }).catch(function () {});
    });
  }

  /* نفس الماتش: بالـ id لو الاتنين عندهم id، وإلا بنفس الفريقين والتاريخ (عشان الماتشات اللي اتسجلت من غير id) */
  function sameMatch(a, b) {
    if (!a || !b) return false;
    if (a.id && b.id) return String(a.id) === String(b.id);
    if (!a.home || !b.home) return false;
    if (!same(a.home, b.home) || !same(a.away || '', b.away || '')) return false;
    var d1 = String(a.date || a.kickoff || '').slice(0, 10);
    var d2 = String(b.date || b.kickoff || '').slice(0, 10);
    return !d1 || !d2 || d1 === d2;
  }
  var api = {
    data: load,
    hasTeam: function (n) { return load().teams.some(function (t) { return same(t, n); }); },
    teamsList: function () { return (load().teams || []).slice(); },
    hasMatch: function (id, o) {
      var probe = o ? { id: o.id || id, home: o.home || '', away: o.away || '', date: o.date || o.kickoff || '' } : { id: id };
      return load().matches.some(function (m) { return sameMatch(m, probe); });
    },
    toggleTeam: function (n) {
      var d = load();
      var i = -1;
      d.teams.forEach(function (t, k) { if (same(t, n)) i = k; });
      if (i > -1) d.teams.splice(i, 1); else d.teams.push(norm(n));
      save(d);
      return i === -1;
    },
    hasSection: function (k) { return load().sections.indexOf(k) > -1; },
    sectionsList: function () { return (load().sections || []).slice(); },
    hasArea: function (k) { return load().areas.indexOf(k) > -1; },
    areasList: function () { return (load().areas || []).slice(); },
    toggleSection: function (k) {
      var d = load(), i = d.sections.indexOf(k);
      if (i > -1) d.sections.splice(i, 1); else d.sections.push(k);
      save(d); syncTags();
      return i === -1;
    },
    toggleArea: function (k) {
      var d = load(), i = d.areas.indexOf(k);
      if (i > -1) d.areas.splice(i, 1); else d.areas.push(k);
      save(d); syncTags();
      return i === -1;
    },
    sectionLabel: function (k) { return SEC_LABEL[k] || k; },
    areaLabel: function (k) { return AREA_LABEL[k] || k; },
    toggleMatch: function (m) {
      var d = load();
      var i = -1;
      d.matches.forEach(function (x, k) { if (sameMatch(x, m)) i = k; });
      if (i > -1) d.matches.splice(i, 1); else d.matches.push(m);
      save(d);
      return i === -1;
    },
    /* زرار متابعة الماتش جوه الكارت */
    chip: function (m) {
      if (!m || !m.id) return '';
      /* مفيش «متابعة الماتش» لماتش خلص */
      if (m.state === 'post') return '';
      var on = api.hasMatch(m.id, m) ? ' is-on' : '';
      var payload = esc(JSON.stringify({ id: m.id, home: m.home || '', away: m.away || '', date: m.date || '', comp: m.comp || '', homeLogo: m.homeLogo || '', awayLogo: m.awayLogo || '' }));
      return '<div class="mt__foot"><button type="button" class="mt__fav' + on + '" data-fav="' + payload + '" data-off="متابعة الماتش" aria-label="متابعة الماتش">' +
        (on ? 'متابَع ✓' : 'متابعة') + '</button></div>';
    },
    /* زرار «متابعة» صغير تحت شعار كل فريق في كارت الماتش */
    teamChip: function (name) {
      if (!name) return '';
      var on = api.hasTeam(name) ? ' is-on' : '';
      return '<button type="button" class="mt__fav mt__fav--team' + on + '" data-team-follow="' + esc(name) + '" data-off="متابعة">' +
        (on ? '✓ متابعة' : 'متابعة') + '</button>';
    },
    /* زرار متابعة قسم */
    sectionBtn: function (k, cls) {
      var on = api.hasSection(k);
      return '<button type="button" class="fbtn' + (on ? ' is-on' : '') + (cls ? ' ' + cls : '') + '" data-section-follow="' + esc(k) + '" data-force="' + (on ? 'off' : 'on') + '" data-off="متابعة القسم">' +
        (on ? '✓ بتتابع القسم' : 'متابعة القسم') + '</button>';
    },
    /* زرار متابعة منطقة */
    areaBtn: function (k, cls) {
      var on = api.hasArea(k);
      return '<button type="button" class="fbtn' + (on ? ' is-on' : '') + (cls ? ' ' + cls : '') + '" data-area-follow="' + esc(k) + '" data-force="' + (on ? 'off' : 'on') + '" data-off="متابعة">' +
        (on ? '✓ بتتابع' : 'متابعة') + '</button>';
    },
    /* زرار متابعة الفريق */
    teamBtn: function (name) {
      var on = api.hasTeam(name) ? ' is-on' : '';
      return '<button type="button" class="fbtn' + on + '" data-team-follow="' + esc(name) + '" data-off="متابعة">' +
        (api.hasTeam(name) ? '✓ متابعة' : 'متابعة') + '</button>';
    }
  };
  api.teamTag = teamTag;
  api.sectionTag = sectionTag;
  api.matchTag = matchTag;
  api.areaTag = areaTag;
  api.syncTags = syncTags;
  window.EZFollow = api;

  /* تعبئة أزرار المتابعة اللي بتتحط في الصفحات (أقسام / مناطق) بالحالة الحقيقية */
  function paintButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-section-btn]'), function (el) {
      var k = el.getAttribute('data-section-btn');
      if (!k || !api.sectionLabel(k)) return;
      el.innerHTML = api.sectionBtn(k, el.getAttribute('data-btn-class') || '');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-area-btn]'), function (el) {
      var k = el.getAttribute('data-area-btn');
      if (!k) return;
      el.innerHTML = api.areaBtn(k, el.getAttribute('data-btn-class') || '');
    });
  }
  api.paintButtons = paintButtons;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paintButtons);
  else paintButtons();

  /* تفعيل الإشعارات */
  /* مهم: ممنوع نسجل /sw.js على نفس النطاق، لأنه بيطرد service worker
     بتاع OneSignal (OneSignalSDKWorker.js) ووقتها الإشعارات بتبطل توصل خالص.
     الدالة دي بتشيل أي sw.js قديم كان اتسجل بالغلط، وتعمل تحديث مرة واحدة. */
  function healWorker() {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.getRegistrations) return;
    navigator.serviceWorker.getRegistrations().then(function (regs) {
      var bad = [];
      (regs || []).forEach(function (r) {
        var u = (r.active && r.active.scriptURL) || (r.waiting && r.waiting.scriptURL) || (r.installing && r.installing.scriptURL) || '';
        if (/\/sw\.js$/.test(u)) bad.push(r);
      });
      if (!bad.length) return;
      return Promise.all(bad.map(function (r) { return r.unregister().catch(function () { return false; }); })).then(function () {
        var key = 'ezsw-healed';
        try {
          if (sessionStorage.getItem(key)) return;
          sessionStorage.setItem(key, '1');
        } catch (e) { return; }
        setTimeout(function () { location.reload(); }, 300);
      });
    }).catch(function () {});
  }
  healWorker();

  /* تأكيد إن عامل الخدمة بتاع OneSignal هو اللي شغال على النطاق — من غيره الإشعار
     بيوصل للسيرفر ومبيتعرضش على الموبايل غير لما الصفحة تفتح */
  function ensurePushWorker() {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.getRegistrations) return Promise.resolve(null);
    return navigator.serviceWorker.getRegistrations().then(function (regs) {
      var ok = (regs || []).some(function (r) {
        var u = (r.active && r.active.scriptURL) || (r.waiting && r.waiting.scriptURL) || (r.installing && r.installing.scriptURL) || '';
        return /OneSignalSDKWorker\.js$/.test(u);
      });
      if (ok) return 'ok';
      return navigator.serviceWorker.register('/OneSignalSDKWorker.js', { scope: '/' }).then(function () { return 'registered'; }).catch(function () { return 'failed'; });
    }).catch(function () { return null; });
  }
  api.ensurePushWorker = ensurePushWorker;

  function statusEl() { return document.getElementById('ez-notif-status'); }
  function setStatus(txt) { var el = statusEl(); if (el) el.textContent = txt; }

  /* حالة الاشتراك الحقيقية في OneSignal — مش إذن المتصفح بس */
  function subState(OS) {
    var s = { os: false, optedIn: false, hasId: false };
    try {
      var p = OS && OS.User && OS.User.PushSubscription;
      if (p) { s.os = true; s.optedIn = !!p.optedIn; s.hasId = !!p.id; }
    } catch (e) {}
    return s;
  }

  /* لو الإذن مسموح والاشتراك مش متصل، بنوصّله لوحده */
  function ensureSubscribed(OS) {
    var p = OS && OS.User && OS.User.PushSubscription;
    if (!p) return Promise.resolve(false);
    var step = Promise.resolve();
    try { if (!p.optedIn && p.optIn) step = Promise.resolve(p.optIn()); } catch (e) {}
    return step.then(function () {
      return new Promise(function (res) { setTimeout(res, 800); });
    }).then(function () {
      var st = subState(OS);
      if (st.optedIn || st.hasId) { syncTags(); return true; }
      return false;
    }).catch(function () { return false; });
  }

  /* صندوق شرح الإشعارات: يختفي تمامًا لما الإشعارات تكون مفعّلة فعلًا،
     ويبقى قصير لو الإذن مرفوض، وبيتعاد حسابه بعد أي تفعيل من غير ريفريش */
  function applyNotifBox(state) {
    var box = document.querySelector('.ez-notif');
    if (!box) return;
    var btn = document.getElementById('ez-notif-btn');
    var intro = box.querySelector('p');
    var hints = box.querySelectorAll('.ez-notif__hint');
    if (state === 'on') { box.hidden = true; box.style.display = 'none'; return; }
    box.hidden = false; box.style.display = '';
    if (state === 'denied') {
      if (intro) intro.textContent = 'الإشعارات مرفوضة من إعدادات المتصفح. عشان تشتغل: دوس على القفل اللي جنب عنوان الموقع ← إشعارات ← السماح، وبعدها حدّث الصفحة.';
      Array.prototype.forEach.call(hints, function (h) { h.style.display = 'none'; });
      if (btn) btn.style.display = 'none';
      return;
    }
    if (btn) btn.style.display = '';
    Array.prototype.forEach.call(hints, function (h) { h.style.display = ''; });
    if (intro) intro.textContent = 'فعّل الإشعارات وهنبلّغك بأي جديد في ماتشات الفرق اللي بتتابعها: بداية الماتش، الأهداف، والنتيجة النهائية.';
  }

  function refreshNotif() {
    if (!('Notification' in window)) { setStatus('المتصفح ده مش بيدعم الإشعارات.'); applyNotifBox('denied'); return; }
    if (Notification.permission === 'denied') { setStatus(''); applyNotifBox('denied'); return; }
    if (Notification.permission !== 'granted') { setStatus(''); applyNotifBox('off'); return; }
    setStatus('بنتأكد من الاشتراك…');
    osReady().then(function (OS) {
      var st = subState(OS);
      if (!st.os) {
        setStatus('إذن الإشعارات مسموح، بس الاشتراك لسه مش متسجل. اعمل تحديث للصفحة، ولو فضلت الرسالة دي دوس «فعّل الإشعارات» تاني.');
        return;
      }
      if (st.optedIn && st.hasId) { setStatus(''); applyNotifBox('on'); return; }
      ensureSubscribed(OS).then(function (ok) {
        if (ok) { setStatus(''); applyNotifBox('on'); return; }
        applyNotifBox('off');
        setStatus('إذن الإشعارات مسموح، بس الاشتراك مش متصل. دوس «فعّل الإشعارات» تاني، ولو ما اتصلش ابعتلنا صورة للشاشة دي.');
      });
    });
  }

  window.EZNotif = {
    refresh: refreshNotif,
    enable: function () {
      if (!('Notification' in window)) { setStatus('المتصفح ده مش بيدعم الإشعارات.'); return Promise.resolve(false); }
      var ask = (window.OneSignal && OneSignal.Notifications && OneSignal.Notifications.requestPermission)
        ? OneSignal.Notifications.requestPermission()
        : Promise.resolve(Notification.permission === 'granted');
      return ask.then(function (p) {
        if (p === false || p === 'denied') { refreshNotif(); return false; }
        return osReady().then(function (OS) {
          return ensureSubscribed(OS).then(function (ok) {
            refreshNotif();
            return ok;
          });
        });
      });
    }
  };

  /* ضغطة على زرار متابعة ماتش أو فريق */
  document.addEventListener('click', function (e) {
    var f = e.target.closest ? e.target.closest('[data-fav]') : null;
    if (f) {
      e.preventDefault(); e.stopPropagation();
      var m = null;
      try { m = JSON.parse(f.getAttribute('data-fav')); } catch (err) {}
      if (m) {
        var on = api.toggleMatch(m);
        /* تسجيل الوسم مباشرة على الاشتراك — من غير ما نستنى المزامنة العامة */
        if (on && m.id) pushTag(matchTag(m.id), '1').then(function () { syncTags(); });
        else if (m.id) osReady().then(function (OS) { try { OS.User.removeTag(matchTag(m.id)); } catch (e) {} syncTags(); });
        f.classList.toggle('is-on', on);
        f.setAttribute('title', on ? 'متابع — دوس للإلغاء' : 'متابعة الماتش');
        f.textContent = on ? 'متابَع ✓' : (f.getAttribute('data-off') || 'متابعة الماتش');
        if (location.search.indexOf('follow') > -1 || document.getElementById('ezf-page')) renderFollow();
      }
      return;
    }
    var sf = e.target.closest ? e.target.closest('[data-section-follow]') : null;
    if (sf) {
      e.preventDefault(); e.stopPropagation();
      var sk = sf.getAttribute('data-section-follow');
      var sForce = sf.getAttribute('data-force') || '';
      var sOn;
      if (sForce === 'off') { if (api.hasSection(sk)) api.toggleSection(sk); sOn = false; }
      else if (sForce === 'on') { if (!api.hasSection(sk)) api.toggleSection(sk); sOn = true; }
      else { sOn = api.toggleSection(sk); }
      sf.classList.toggle('is-on', sOn);
      sf.textContent = sOn ? ('✓ بتتابع ' + api.sectionLabel(sk)) : (sf.getAttribute('data-off') || ('متابعة ' + api.sectionLabel(sk)));
      paintButtons();
      var fboxS = document.getElementById('ezf-page');
      if (fboxS) renderFollow();
      return;
    }
    var af = e.target.closest ? e.target.closest('[data-area-follow]') : null;
    if (af) {
      e.preventDefault(); e.stopPropagation();
      var ak = af.getAttribute('data-area-follow');
      var aForce = af.getAttribute('data-force') || '';
      var aOn;
      if (aForce === 'off') { if (api.hasArea(ak)) api.toggleArea(ak); aOn = false; }
      else if (aForce === 'on') { if (!api.hasArea(ak)) api.toggleArea(ak); aOn = true; }
      else { aOn = api.toggleArea(ak); }
      af.classList.toggle('is-on', aOn);
      af.textContent = aOn ? ('✓ بتتابع ' + api.areaLabel(ak)) : (af.getAttribute('data-off') || ('متابعة ' + api.areaLabel(ak)));
      var fboxA = document.getElementById('ezf-page');
      if (fboxA) renderFollow();
      return;
    }
    var t = e.target.closest ? e.target.closest('[data-team-follow]') : null;
    if (t) {
      e.preventDefault(); e.stopPropagation();
      var nm = t.getAttribute('data-team-follow');
      var force = t.getAttribute('data-force') || '';
      var wasOn = api.hasTeam(nm);
      var on2;
      if (force === 'off') { if (wasOn) api.toggleTeam(nm); on2 = false; }
      else if (force === 'on') { if (!wasOn) api.toggleTeam(nm); on2 = true; }
      else { on2 = api.toggleTeam(nm); }
      if (on2) pushTag(teamTag(nm), '1').then(function () { syncTags(); });
      else osReady().then(function (OS) { try { OS.User.removeTag(teamTag(nm)); } catch (e) {} syncTags(); });
      t.classList.toggle('is-on', on2);
      t.textContent = on2 ? ('✓ بتتابع ' + nm) : (t.getAttribute('data-off') || ('متابعة ' + nm));
      syncTags();
      var box = document.getElementById('ezf-page');
      if (box) renderFollow();
    }
  }, true);

  /* ---------- صفحة المتابعات ---------- */
  function matchRow(m, live) {
    var link = String(m.id).indexOf('fg-') === 0 ? ('match.html?fg=' + encodeURIComponent(m.id)) : ('match.html?id=' + encodeURIComponent(m.id));
    /* النتيجة جنب كل فريق — مش سطر واحد مجمّع (بيتقري مقلوب في RTL) */
    var hs = (m.hs == null || m.hs === '') ? '' : ('<b class="ezf__sc">' + esc(m.hs) + '</b>');
    var as = (m.as == null || m.as === '') ? '' : ('<b class="ezf__sc">' + esc(m.as) + '</b>');
    var when = m.status === 'in' ? ('مباشر' + (m.minute ? (' د ' + m.minute) : ''))
      : (m.status === 'post' ? 'انتهت' : (dateAr(m.date) + ' — ' + timeAr(m.date)));
    return '<a class="ezf__row" href="' + link + '">' +
      '<span class="ezf__t">' + esc(m.home) + hs + '</span>' +
      '<span class="ezf__mid">' + esc(when) + '</span>' +
      '<span class="ezf__t ezf__t--a">' + as + esc(m.away) + '</span>' +
      '<span class="ezf__c">' + esc(m.comp || '') + '</span></a>';
  }

  /* قسم الفرق المتابَعة بشكل فوري من المتصفح — قبل أي نت، عشان زر «إلغاء المتابعة»
     يظهر على طول حتى لو caf.json اتأخر أو ماجاش */
  function teamsShell(d) {
    var out = '<div class="ezf__sec"><h3>الفرق اللي بتتابعها</h3>';
    if (!d.teams.length) return out + '<p class="ezf__empty">مش متابع أي فريق — اختار من القايمة تحت.</p></div>';
    d.teams.forEach(function (t) {
      out += '<div class="ezf__team"><div class="ezf__th"><a href="team.html?t=' + encodeURIComponent(t) + '">' + esc(t) + '</a>' +
        '<button type="button" class="fbtn fbtn--off" data-team-follow="' + esc(t) + '" data-force="off">إلغاء المتابعة</button></div>' +
        '<div class="ezf__lbl">بيتم تحميل الماتشات…</div></div>';
    });
    out += '</div>' + secGroups(d) + areaGroups(d);
    return out;
  }

  /* مجموعتا الأقسام والمناطق — نفس شكل مجموعات الفرق ونفس زرار «إلغاء المتابعة» */
  function secGroups(d) {
    var out = '<div class="ezf__sec"><h3>الأقسام اللي بتتابعها</h3>';
    if (!d.sections || !d.sections.length) return out + '<p class="ezf__empty">مش متابع أي قسم — دوس «متابعة» في صفحة أي قسم.</p></div>';
    d.sections.forEach(function (k) {
      out += '<div class="ezf__team"><div class="ezf__th"><a href="section-' + esc(k) + '.html">' + esc(api.sectionLabel(k)) + '</a>' +
        '<button type="button" class="fbtn fbtn--off" data-section-follow="' + esc(k) + '" data-force="off">إلغاء المتابعة</button></div>' +
        '<div class="ezf__lbl">هيوصلك إشعار بكل خبر جديد في القسم ده.</div></div>';
    });
    return out + '</div>';
  }
  function areaGroups(d) {
    var out = '<div class="ezf__sec"><h3>المناطق اللي بتتابعها</h3>';
    if (!d.areas || !d.areas.length) return out + '<p class="ezf__empty">مش متابع أي منطقة — دوس «متابعة» جنب أي منطقة في صفحة الطقس.</p></div>';
    d.areas.forEach(function (k) {
      out += '<div class="ezf__team"><div class="ezf__th"><a href="weather.html">' + esc(api.areaLabel(k)) + '</a>' +
        '<button type="button" class="fbtn fbtn--off" data-area-follow="' + esc(k) + '" data-force="off">إلغاء المتابعة</button></div>' +
        '<div class="ezf__lbl">هيوصلك إشعار بس لما يحصل تغيير مهم في الطقس.</div></div>';
    });
    return out + '</div>';
  }

  function renderFollow() {
    var box = document.getElementById('ezf-page');
    if (!box) return;
    var d = api.data();
    box.innerHTML = teamsShell(d);
    fetch('caf.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var all = ((j && j.matches) || []).map(function (m) {
          return { id: m.id, home: m.home, away: m.away, date: m.date, comp: m.comp, status: m.status, hs: m.hs, as: m.as, minute: m.minute, homeLogo: m.homeLogo, awayLogo: m.awayLogo };
        });
        var now = Date.now();
        var out = '';

        out += '<div class="ezf__sec"><h3>الفرق اللي بتتابعها</h3>';
        if (!d.teams.length) out += '<p class="ezf__empty">مش متابع أي فريق — اختار من القايمة تحت.</p>';
        d.teams.forEach(function (t) {
          var mine = all.filter(function (m) { return same(m.home, t) || same(m.away, t); });
          var next = mine.filter(function (m) { return m.status === 'pre' && new Date(m.date).getTime() > now - 3 * 3600e3; }).sort(function (a, b) { return new Date(a.date) - new Date(b.date); })[0];
          var last = mine.filter(function (m) { return m.status === 'post'; }).sort(function (a, b) { return new Date(b.date) - new Date(a.date); })[0];
          out += '<div class="ezf__team"><div class="ezf__th"><a href="team.html?t=' + encodeURIComponent(t) + '">' + esc(t) + '</a>' +
            '<button type="button" class="fbtn fbtn--off" data-team-follow="' + esc(t) + '" data-force="off">إلغاء المتابعة</button></div>';
          out += next ? ('<div class="ezf__lbl">الجاي</div>' + matchRow(next)) : '<div class="ezf__lbl">مفيش ماتش جاي معروف دلوقتي</div>';
          out += last ? ('<div class="ezf__lbl">آخر نتيجة</div>' + matchRow(last)) : '';
          out += '</div>';
        });
        out += '</div>';
        out += secGroups(d) + areaGroups(d);

        /* قايمة كل الفرق — زرار «متابعة» للفرق اللي مش متابَعة */
        var names = [];
        all.forEach(function (m) {
          [m.home, m.away].forEach(function (n) {
            if (!n) return;
            var known = names.some(function (x) { return same(x, n); });
            if (!known) names.push(n);
          });
        });
        names.sort(function (a, b) { return a.localeCompare(b, 'ar'); });
        var rest = names.filter(function (n) { return !api.hasTeam(n); });
        out += '<div class="ezf__sec"><h3>كل الفرق</h3>';
        if (!rest.length) out += '<p class="ezf__empty">مفيش فرق تانية في الجدول دلوقتي.</p>';
        else {
          out += '<div class="ezf__all">';
          rest.forEach(function (n) {
            out += '<span class="ezf__chip"><span class="ezf__cn">' + esc(n) + '</span>' +
              '<button type="button" class="fbtn" data-team-follow="' + esc(n) + '" data-force="on">متابعة</button></span>';
          });
          out += '</div>';
        }
        out += '</div>';

        out += '<div class="ezf__sec"><h3>ماتشات بتتابعها</h3>';
        /* ماتشات الفرق المتابَعة + أي ماتشات متعلّم عليها ★، من غير تكرار */
        var seen = {}, picks = [];
        d.teams.forEach(function (t) {
          all.filter(function (m) { return same(m.home, t) || same(m.away, t); }).forEach(function (m) {
            if (seen[m.id]) return; seen[m.id] = 1; picks.push(m);
          });
        });
        d.matches.forEach(function (sm) {
          var live = null;
          all.forEach(function (m) { if (m.id === sm.id) live = m; });
          var mm = live || sm;
          if (mm && mm.id && !seen[mm.id]) { seen[mm.id] = 1; picks.push(mm); }
        });
        picks.sort(function (a, b) {
          var A = new Date(a.date).getTime(), B = new Date(b.date).getTime();
          var fa = A >= now - 3 * 3600e3 ? 0 : 1, fb = B >= now - 3 * 3600e3 ? 0 : 1;
          if (fa !== fb) return fa - fb;
          return fa === 0 ? A - B : B - A;
        });
        if (!picks.length) out += '<p class="ezf__empty">مفيش ماتشات لفرقك دلوقتي. دوس «متابعة» تحت أي فريق في صفحة الرياضة.</p>';
        else picks.slice(0, 12).forEach(function (m) { out += matchRow(m); });
        out += '</div>';
        box.innerHTML = out;
      })
      .catch(function () {
        /* لو بيانات الماتشات ماجتش: نسيب قسم الفرق وزر «إلغاء المتابعة» ظاهر */
        box.innerHTML = teamsShell(d) + '<p class="ezf__empty">مقدرناش نحمّل بيانات الماتشات دلوقتي. جرّب تحديث الصفحة.</p>';
      });
  }
  api.renderFollow = renderFollow;

  /* ---------- صفحة الفريق ---------- */
  function renderTeam() {
    var box = document.getElementById('ezteam');
    if (!box) return;
    var q = new URLSearchParams(location.search);
    var name = q.get('t') || '';
    if (!name) { box.innerHTML = '<div class="mp__err"><a href="sports.html">→ صفحة الرياضة</a></div>'; return; }
    fetch('caf.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var all = (j && j.matches) || [];
        var mine = all.filter(function (m) { return same(m.home, name) || same(m.away, name); });
        var logo = '';
        mine.forEach(function (m) { if (!logo) { if (same(m.home, name) && m.homeLogo) logo = m.homeLogo; else if (same(m.away, name) && m.awayLogo) logo = m.awayLogo; } });
        var next = mine.filter(function (m) { return m.status !== 'post'; }).sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
        var done = mine.filter(function (m) { return m.status === 'post'; }).sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
        var out = '<div class="tpage__h">' + (logo ? '<img class="tpage__lg" src="' + esc(logo) + '" alt="">' : '') +
          '<div><h2 class="tpage__n">' + esc(name) + '</h2><div class="tpage__s">الموقع الرسمي لصفحة الفريق على عزبة زكي</div></div>' +
          api.teamBtn(name) + '</div>';
        out += '<div class="ezf__sec"><h3>الماتشات الجاية</h3>' +
          (next.length ? next.slice(0, 8).map(function (m) { return matchRow(m); }).join('') : '<p class="ezf__empty">مفيش ماتشات جاية معروفة دلوقتي.</p>') + '</div>';
        out += '<div class="ezf__sec"><h3>آخر النتايج</h3>' +
          (done.length ? done.slice(0, 8).map(function (m) { return matchRow(m); }).join('') : '<p class="ezf__empty">مفيش نتايج مسجلة.</p>') + '</div>';
        out += '<p class="ezf__note">البيانات من فيل جول — بتتحدّث مع تحديث الموقع.</p>';
        box.innerHTML = out;
        document.title = name + ' — الماتشات والنتايج | عزبة زكي';
      })
      .catch(function () { box.innerHTML = '<p class="ezf__empty">مقدرناش نحمّل بيانات الفريق دلوقتي.</p>'; });
  }

  /* اشتراك اتغيّر (سماح/إلغاء) → نحدّث الصندوق فورًا من غير ريفريش */
  try {
    osReady().then(function (OS) {
      try {
        if (OS && OS.User && OS.User.PushSubscription && OS.User.PushSubscription.addEventListener) {
          OS.User.PushSubscription.addEventListener('change', function () { refreshNotif(); });
        }
      } catch (e) {}
    });
  } catch (e) {}

  document.addEventListener('DOMContentLoaded', function () {
    if (document.getElementById('ezf-page')) renderFollow();
    if (document.getElementById('ezteam')) renderTeam();
    refreshNotif();
    var b = document.getElementById('ez-notif-btn');
    if (b) b.addEventListener('click', function () { window.EZNotif.enable(); });
    syncTags();
  });
})();
