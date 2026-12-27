/* بانر تنبيه الطقس + تنبيهات المتصفح للطقس
   بيقرأ data/weather-alert.json (الحالة/العنوان/التفاصيل/وقت التحديث).
   البانر بيظهر بس لما status = "warning"، وبيفضل مخفي في الحالة العادية.
   زرار «فعّل تنبيهات الطقس» في صفحة الطقس بيطلب إذن المتصفح،
   ولو اتفعّل بيطلع نوتيفيكيشن لما وقت التحديث يتغير والحالة تحذير والصفحة مفتوحة. */
(function () {
  'use strict';
  var URL_JSON = 'data/weather-alert.json';
  var DISMISS_KEY = 'ezwx:dismiss';
  var NOTIF_KEY = 'ezwx:notif';
  var LAST_KEY = 'ezwx:last';
  var POLL_MS = 3 * 60 * 1000;

  function arTime(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return new Intl.DateTimeFormat('ar-EG', {
        timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit',
        day: 'numeric', month: 'long'
      }).format(d);
    } catch (e) { return ''; }
  }

  function dismissedFor(updated) {
    try { return localStorage.getItem(DISMISS_KEY) === String(updated || ''); } catch (e) { return false; }
  }

  function buildBanner(data) {
    var old = document.getElementById('ezwx-banner');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    if (!data || data.status !== 'warning') return null;
    if (dismissedFor(data.updated)) return null;

    var box = document.createElement('div');
    box.id = 'ezwx-banner';
    box.setAttribute('role', 'alert');
    box.style.cssText = [
      'position:relative', 'z-index:9998', 'background:linear-gradient(180deg,#c8102e,#a30d25)',
      'color:#fff', 'padding:12px 46px 12px 14px', 'font-family:inherit', 'line-height:1.8',
      'box-shadow:0 4px 14px rgba(0,0,0,.28)', 'border-bottom:3px solid #ffd54a'
    ].join(';');

    var t = document.createElement('div');
    t.style.cssText = 'font-weight:900;font-size:17px;margin-bottom:2px';
    t.textContent = data.title || 'تنبيه طقس';
    box.appendChild(t);

    if (data.details) {
      var p = document.createElement('div');
      p.style.cssText = 'font-size:14.5px;font-weight:600;opacity:.97';
      p.textContent = data.details;
      box.appendChild(p);
    }

    var meta = document.createElement('div');
    meta.style.cssText = 'font-size:12px;opacity:.85;margin-top:4px';
    var bits = [];
    if (data.updated) bits.push('آخر تحديث: ' + arTime(data.updated));
    if (data.source) bits.push(data.source);
    meta.textContent = bits.join(' — ');
    if (bits.length) box.appendChild(meta);

    var close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', 'إغلاق التنبيه');
    close.textContent = '✕';
    close.style.cssText = [
      'position:absolute', 'top:8px', 'left:10px', 'width:30px', 'height:30px',
      'border-radius:50%', 'border:0', 'background:rgba(0,0,0,.25)', 'color:#fff',
      'font-size:15px', 'cursor:pointer', 'line-height:1'
    ].join(';');
    close.addEventListener('click', function () {
      try { localStorage.setItem(DISMISS_KEY, String(data.updated || '')); } catch (e) {}
      if (box.parentNode) box.parentNode.removeChild(box);
    });
    box.appendChild(close);

    document.body.insertBefore(box, document.body.firstChild);
    return box;
  }

  function notify(data) {
    try {
      if (!('Notification' in window)) return false;
      if (Notification.permission !== 'granted') return false;
      if (!data || data.status !== 'warning') return false;
      var n = new Notification(data.title || 'تنبيه طقس — عزبة زكي', {
        body: data.details || 'في تنبيه طقس جديد على موقع عزبة زكي.',
        icon: 'icon-notif-weather.png',
        badge: 'icon-notif-weather.png',
        dir: 'rtl',
        lang: 'ar',
        tag: 'ezwx-' + (data.updated || '')
      });
      n.onclick = function () { try { window.focus(); n.close(); } catch (e) {} };
      return true;
    } catch (e) { return false; }
  }

  function load(silent) {
    return fetch(URL_JSON + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return null;
        buildBanner(data);
        if (!silent) {
          var last = null;
          try { last = localStorage.getItem(LAST_KEY); } catch (e) {}
          if (last && last !== String(data.updated || '')) notify(data);
          try { localStorage.setItem(LAST_KEY, String(data.updated || '')); } catch (e) {}
        }
        return data;
      })
      .catch(function () { return null; });
  }

  /* زرار تنبيهات الطقس في صفحة الطقس */
  function setupButton() {
    var btn = document.getElementById('wx-notif-btn');
    if (!btn) return;
    var state = document.getElementById('wx-notif-state');

    function paint() {
      var on = false;
      try { on = localStorage.getItem(NOTIF_KEY) === '1'; } catch (e) {}
      var granted = ('Notification' in window) && Notification.permission === 'granted';
      if (state) {
        if (on && granted) { state.textContent = 'التنبيهات مفعّلة على المتصفح ده'; }
        else if (!('Notification' in window)) { state.textContent = 'المتصفح ده مش بيدعم تنبيهات المتصفح'; }
        else if (Notification.permission === 'denied') { state.textContent = 'التنبيهات مرفوضة من إعدادات المتصفح — فعّلها من إعدادات الموقع'; }
        else { state.textContent = 'هتوصلك نوتيفيكيشن على المتصفح ده أول ما ينزل تنبيه طقس'; }
      }
      btn.textContent = (on && granted) ? 'تنبيهات الطقس مفعّلة' : 'فعّل تنبيهات الطقس';
      btn.disabled = !('Notification' in window);
    }

    btn.addEventListener('click', function () {
      if (!('Notification' in window)) return;
      if (Notification.permission === 'granted') {
        try { localStorage.setItem(NOTIF_KEY, '1'); } catch (e) {}
        notify({ status: 'warning', title: 'تنبيهات الطقس اتفعّلت', details: 'هيوصلك تنبيه هنا أول ما ينزل تحذير طقس جديد على عزبة زكي.', updated: 'test' });
        paint();
        return;
      }
      Notification.requestPermission().then(function (p) {
        if (p === 'granted') {
          try { localStorage.setItem(NOTIF_KEY, '1'); } catch (e) {}
          notify({ status: 'warning', title: 'تنبيهات الطقس اتفعّلت', details: 'هيوصلك تنبيه هنا أول ما ينزل تحذير طقس جديد على عزبة زكي.', updated: 'test' });
        }
        paint();
      }).catch(function () { paint(); });
    });

    paint();
  }

  /* إصلاح تلقائي للاشتراك: لو الإذن مفعّل بس اشتراك OneSignal وقع أو اتفصل،
     بنرجّعه من غير ما نطلب من الزائر يعمل حاجة. وبنعيد وسوم المتابعة المحفوظة. */
  function repairPush() {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      var OS = window.OneSignal;
      if (!OS || !OS.User || !OS.User.PushSubscription) return;
      var p = OS.User.PushSubscription;
      var broken = (!p.optedIn) || !p.id;
      if (broken) { try { p.optIn(); } catch (e) {} }
      var keys = [];
      try { keys = JSON.parse(localStorage.getItem('ezfollow-tags') || '[]'); } catch (e) { keys = []; }
      if (keys && keys.length && OS.User.addTags) {
        setTimeout(function () {
          try {
            var t = {};
            keys.forEach(function (k) { t[k] = '1'; });
            OS.User.addTags(t);
          } catch (e) {}
        }, 2500);
      }
    } catch (e) {}
  }

  function start() {
    setupButton();
    load(false);
    setInterval(function () { load(false); }, POLL_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else { start(); }

  if (window.OneSignalDeferred) {
    window.OneSignalDeferred.push(function () { setTimeout(repairPush, 1500); });
  } else {
    setTimeout(repairPush, 2500);
  }

  window.EZWX = { load: load, render: buildBanner, notify: notify };
})();
