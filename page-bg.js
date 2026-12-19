/* خلفية كل صفحة معبّرة عنها: قرية للرئيسية، أخبار للأخبار، طقس حسب الحالة، ملعب للرياضة */
(function () {
  'use strict';
  var p = location.pathname.replace(/^.*\//, '') || 'index.html';
  var pg = 'news';
  if (/^(index\.html)?$/.test(p) || p === '') pg = 'home';
  else if (/^weather\.html$/.test(p)) pg = 'weather';
  else if (/^(sports|match|scoreboard|team|sports-news)\.html$/.test(p)) pg = 'sport';
  else if (/^(section-|news-|archive)/.test(p)) pg = 'news';
  else pg = 'home';
  function set(v) { try { document.body.setAttribute('data-pg', v); } catch (e) {} }
  if (document.body) set(pg);
  else document.addEventListener('DOMContentLoaded', function () { set(pg); });

  if (pg !== 'weather') return;

  /* حالة الطقس الحالية للعزبة من Open-Meteo — نختار صورة على حسب الحالة */
  function pick(code, isNight) {
    if (isNight) return 'night';
    if (code == null) return 'sun';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95)) return 'rain';
    if (code >= 71 && code <= 77) return 'rain';
    if (code === 0 || code === 1) return 'sun';
    return 'cloud';
  }
  try {
    var u = 'https://api.open-meteo.com/v1/forecast?latitude=31.19&longitude=31.52&current=temperature_2m,weather_code,is_day&timezone=Africa%2FCairo';
    fetch(u, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var c = (j && j.current) || {};
      var v = pick(c.weather_code, c.is_day === 0);
      document.body.setAttribute('data-wx', v);
    }).catch(function () {});
  } catch (e) {}
})();
