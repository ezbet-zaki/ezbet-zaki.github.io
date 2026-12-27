/* تنبيهات الطقس على الموقع — مطر أو رياح قوية في الساعات الجاية.
   البيانات من أوبن ميتيو (نفس مصدر صفحة الطقس، خلية شربين).
   التنبيه بيظهر تحت شريط الأقسام، بيتقفل بضغطة، ويفضل مقفول ٦ ساعات.
   لو المصدر وقع أو مفيش تنبيه: مفيش أي حاجة بتظهر خالص. */
(function () {
  'use strict';
  var LAT = 31.2039, LON = 31.5255;      // خلية شربين — نفس الخلية اللي صفحة الطقس بتستخدمها
  var RAIN_P = 20;                        // احتمال مطر % في أي ساعة جوه المدة
  var RAIN_MM = 0.2;                      // أو كمية مطر في الساعة (مم)
  var WIND_KMH = 30;                      // سرعة الرياح
  var GUST_KMH = 60;                      // الهبات
  var SPAN = 12;                          // بنبص على كام ساعة جاية
  var HIDE_KEY = 'ezwx:hide';
  var CACHE_KEY = 'ezwx:last', CACHE_MS = 600000;   // نفس التنبيه مايتجابش تاني في كل صفحة

  function hourAr(iso) {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
        hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo'
      }).format(new Date(iso));
    } catch (e) { return ''; }
  }
  function num(v) { return (v === null || v === undefined || isNaN(Number(v))) ? null : Number(v); }
  function hidden(sig) {
    try { return localStorage.getItem(HIDE_KEY) === sig; } catch (e) { return false; }
  }
  function hide(sig) {
    try { localStorage.setItem(HIDE_KEY, sig); } catch (e) {}
  }
  function remove() {
    var old = document.getElementById('wxa');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function render(alerts, sig) {
    remove();
    if (!alerts.length || hidden(sig)) return;
    var nav = document.querySelector('nav.nav');
    if (!nav) return;
    var box = document.createElement('div');
    box.id = 'wxa';
    box.className = 'wxa' + (alerts.some(function (a) { return a.kind === 'rain'; }) ? ' wxa--rain' : ' wxa--wind');
    box.setAttribute('role', 'status');
    box.innerHTML = '<div class="wxa__in">' +
      alerts.map(function (a) {
        return '<div class="wxa__row"><span class="wxa__ic" aria-hidden="true">' + a.icon + '</span>' +
          '<span class="wxa__txt"><b>' + a.title + '</b> ' + a.text + '</span></div>';
      }).join('') +
      '<button class="wxa__x" type="button" aria-label="إغلاق التنبيه">×</button></div>';
    nav.parentNode.insertBefore(box, nav.nextSibling);
    var x = box.querySelector('.wxa__x');
    if (x) x.addEventListener('click', function () { hide(sig); remove(); });
  }

  function cached() {
    try {
      var r = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (r && (Date.now() - r.t) < CACHE_MS) return r;
    } catch (e) {}
    return null;
  }
  function save(alerts, sig) {
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), a: alerts, s: sig })); } catch (e) {}
  }

  function run() {
    var c = cached();
    if (c) render(c.a || [], c.s || 'none');
    var u = 'https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON +
      '&hourly=precipitation_probability,precipitation,wind_speed_10m,wind_gusts_10m' +
      '&timezone=Africa%2FCairo&forecast_days=2&wind_speed_unit=kmh';
    fetch(u, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('bad');
      return r.json();
    }).then(function (j) {
      var h = j.hourly || {};
      var times = h.time || [];
      if (!times.length) return;
      var now = Date.now(), start = 0;
      for (var i = 0; i < times.length; i++) {
        if (new Date(times[i]).getTime() >= now - 3600000) { start = i; break; }
      }
      var end = Math.min(start + SPAN, times.length);
      var alerts = [];
      var sig = '';
      /* ---- مطر ---- */
      var pMax = -1, pAt = '', mmAt = '', mmBest = -1;
      for (var k = start; k < end; k++) {
        var p = num((h.precipitation_probability || [])[k]);
        var mm = num((h.precipitation || [])[k]);
        if (p !== null && p > pMax) { pMax = p; pAt = times[k]; }
        if (mm !== null && mm > mmBest) { mmBest = mm; mmAt = times[k]; }
      }
      if (pMax >= RAIN_P || mmBest >= RAIN_MM) {
        var when = hourAr(pAt || mmAt);
        var txt = (pMax >= RAIN_P)
          ? 'احتمال مطر يوصل ' + Math.round(pMax) + '% حوالي الساعة ' + when + ' بتوقيت القاهرة.'
          : 'مطر متوقع حوالي الساعة ' + when + ' (حوالي ' + (Math.round(mmBest * 10) / 10) + ' مم في الساعة).';
        alerts.push({ kind: 'rain', icon: '🌧️', title: 'تنبيه مطر:', text: txt + ' خد معاك شمسية لو خارج.' });
        sig += 'r' + String(pAt || mmAt).slice(0, 13) + Math.round(pMax);
      }
      /* ---- رياح ---- */
      var wMax = -1, wAt = '', gMax = -1, gAt = '';
      for (var m = start; m < end; m++) {
        var w = num((h.wind_speed_10m || [])[m]);
        var g = num((h.wind_gusts_10m || [])[m]);
        if (w !== null && w > wMax) { wMax = w; wAt = times[m]; }
        if (g !== null && g > gMax) { gMax = g; gAt = times[m]; }
      }
      if (wMax >= WIND_KMH || gMax >= GUST_KMH) {
        var wtxt = 'سرعة الرياح توصل ' + Math.round(wMax) + ' كم في الساعة حوالي الساعة ' + hourAr(wAt) + ' بتوقيت القاهرة.';
        if (gMax >= GUST_KMH) wtxt += ' والهبات توصل ' + Math.round(gMax) + ' كم في الساعة.';
        alerts.push({ kind: 'wind', icon: '💨', title: 'تنبيه رياح:', text: wtxt + ' ثبّت أي حاجة خفيفة على السطوح.' });
        sig += 'w' + String(wAt).slice(0, 13) + Math.round(wMax);
      }
      save(alerts, sig || 'none');
      render(alerts, sig || 'none');
    }).catch(function () { /* المصدر وقع — مفيش تنبيه ومفيش رسالة */ });
  }

  function boot() {
    if (!document.querySelector('nav.nav')) return;
    run();
    setInterval(function () { if (!document.hidden) run(); }, 600000);   // كل 10 دقايق
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
