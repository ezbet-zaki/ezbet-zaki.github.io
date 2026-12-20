/* صفحة الطقس — بيانات Open-Meteo (مجاني بدون مفتاح) + رادار RainViewer
   كل الأرقام بتيجي من المصدر لحظيًا. لو المصدر وقع بنعرض رسالة واضحة ومفيش أرقام. */
(function () {
  'use strict';

  var PLACES = [
    { id: 'ezba', name: 'عزبة زكي', lat: 31.1930, lon: 31.5380, zoom: 13 },
    { id: 'sherbin', name: 'شربين', lat: 31.2039, lon: 31.5255, zoom: 9 },
    { id: 'kafr', name: 'كفر الترعة الجديد', lat: 31.1900, lon: 31.5400, zoom: 12 },
    { id: 'mansoura', name: 'المنصورة', lat: 31.0409, lon: 31.3785, zoom: 11 },
    { id: 'damietta', name: 'دمياط', lat: 31.4165, lon: 31.8133, zoom: 11 },
    { id: 'portsaid', name: 'بورسعيد', lat: 31.2653, lon: 32.3019, zoom: 11 },
    { id: 'cairo', name: 'القاهرة', lat: 30.0444, lon: 31.2357, zoom: 10 },
    { id: 'delta', name: 'الدلتا (طنطا)', lat: 30.7885, lon: 30.9982, zoom: 10 }
  ];

  var WCODE = {
    0: ['صافي', '☀️'], 1: ['صافي غالبًا', '🌤️'], 2: ['غيوم متفرقة', '⛅'], 3: ['غائم', '☁️'],
    45: ['شبورة', '🌫️'], 48: ['شبورة متجمدة', '🌫️'],
    51: ['رذاذ خفيف', '🌦️'], 53: ['رذاذ', '🌦️'], 55: ['رذاذ كثيف', '🌦️'],
    56: ['رذاذ متجمد', '🌧️'], 57: ['رذاذ متجمد كثيف', '🌧️'],
    61: ['مطر خفيف', '🌦️'], 63: ['مطر', '🌧️'], 65: ['مطر غزير', '🌧️'],
    66: ['مطر متجمد', '🌧️'], 67: ['مطر متجمد غزير', '🌧️'],
    71: ['ثلج خفيف', '🌨️'], 73: ['ثلج', '🌨️'], 75: ['ثلج كثيف', '🌨️'],
    77: ['حبيبات ثلج', '🌨️'],
    80: ['زخات خفيفة', '🌦️'], 81: ['زخات مطر', '🌧️'], 82: ['زخات غزيرة', '⛈️'],
    85: ['زخات ثلج', '🌨️'], 86: ['زخات ثلج كثيفة', '🌨️'],
    95: ['عاصفة رعدية', '⛈️'], 96: ['عاصفة رعدية بحبيبات ثلج', '⛈️'], 99: ['عاصفة رعدية شديدة', '⛈️']
  };

  var DIRS = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];

  function desc(c) { return (WCODE[c] || ['أجواء متقلبة', '🌡️'])[0]; }
  function emo(c) { return (WCODE[c] || ['أجواء متقلبة', '🌡️'])[1]; }
  function windDir(d) { return DIRS[Math.round(((d % 360) / 45)) % 8]; }
  function num(n, d) { return (n == null || isNaN(n)) ? '—' : (d === 0 ? Math.round(n) : Number(n).toFixed(d)); }

  function dayAr(iso) {
    var d = new Date(iso + 'T12:00:00');
    return new Intl.DateTimeFormat('ar-EG', { weekday: 'long' }).format(d);
  }
  function dateAr(iso) {
    var d = new Date(iso + 'T12:00:00');
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }).format(d);
  }
  function hourAr(iso) {
    var d = new Date(iso);
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(d);
  }

  var URL = 'https://api.open-meteo.com/v1/forecast';
  var PARAMS = '&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m' +
    '&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,relative_humidity_2m,apparent_temperature' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset' +
    '&timezone=Africa%2FCairo&forecast_days=7&wind_speed_unit=kmh';

  var state = { place: PLACES[0], data: {} };

  function fetchPlace(p) {
    var u = URL + '?latitude=' + p.lat + '&longitude=' + p.lon + PARAMS;
    return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('bad'); return r.json(); });
  }

  function renderNow(p, j) {
    var c = j.current || {};
    var d = j.daily || {};
    var box = document.getElementById('wx-now');
    box.innerHTML =
      '<div class="wx-hero__place">' + p.name + '</div>' +
      '<div class="wx-hero__main">' +
        '<div class="wx-hero__temp">' + num(c.temperature_2m, 0) + '<span>°</span></div>' +
        '<div class="wx-hero__side">' +
          '<div class="wx-hero__emo">' + emo(c.weather_code) + '</div>' +
          '<div class="wx-hero__desc">' + desc(c.weather_code) + '</div>' +
          '<div class="wx-hero__feel">إحساس ' + num(c.apparent_temperature, 0) + '°</div>' +
        '</div>' +
      '</div>' +
      '<div class="wx-hero__grid">' +
        '<div class="wx-cell"><b>' + num(c.relative_humidity_2m, 0) + '%</b><span>الرطوبة</span></div>' +
        '<div class="wx-cell"><b>' + num(c.wind_speed_10m, 0) + ' كم/س</b><span>الرياح ' + windDir(c.wind_direction_10m || 0) + '</span></div>' +
        '<div class="wx-cell"><b>' + num(c.wind_gusts_10m, 0) + ' كم/س</b><span>هبات</span></div>' +
        '<div class="wx-cell"><b>' + num(c.precipitation, 1) + ' مم</b><span>مطر الآن</span></div>' +
        '<div class="wx-cell"><b>' + num((d.temperature_2m_max || [])[0], 0) + '°</b><span>العظمى</span></div>' +
        '<div class="wx-cell"><b>' + num((d.temperature_2m_min || [])[0], 0) + '°</b><span>الصغرى</span></div>' +
      '</div>' +
      '<div class="wx-hero__foot">الشروق ' + hourAr((d.sunrise || [])[0]) + ' · الغروب ' + hourAr((d.sunset || [])[0]) +
        ' · تحديث ' + hourAr(new Date().toISOString()) + '</div>';
  }

  function renderHourly(j) {
    var h = j.hourly || {};
    var times = h.time || [];
    var now = Date.now();
    var start = 0;
    for (var i = 0; i < times.length; i++) { if (new Date(times[i]).getTime() >= now - 3600000) { start = i; break; } }
    var rows = [];
    for (var k = start; k < Math.min(start + 24, times.length); k++) {
      rows.push('<div class="wx-h"><div class="wx-h__t">' + hourAr(times[k]) + '</div>' +
        '<div class="wx-h__e">' + emo(h.weather_code[k]) + '</div>' +
        '<div class="wx-h__temp">' + num(h.temperature_2m[k], 0) + '°</div>' +
        '<div class="wx-h__rain">' + num(h.precipitation_probability[k], 0) + '%</div>' +
        '<div class="wx-h__w">' + num(h.wind_speed_10m[k], 0) + '</div></div>');
    }
    document.getElementById('wx-hourly').innerHTML = rows.join('');
  }

  function renderDaily(j) {
    var d = j.daily || {};
    var out = [];
    for (var i = 0; i < (d.time || []).length; i++) {
      out.push('<div class="wx-d">' +
        '<div class="wx-d__day">' + (i === 0 ? 'النهاردة' : dayAr(d.time[i])) + '</div>' +
        '<div class="wx-d__date">' + dateAr(d.time[i]) + '</div>' +
        '<div class="wx-d__e">' + emo(d.weather_code[i]) + '</div>' +
        '<div class="wx-d__desc">' + desc(d.weather_code[i]) + '</div>' +
        '<div class="wx-d__temps"><b>' + num(d.temperature_2m_max[i], 0) + '°</b> / ' + num(d.temperature_2m_min[i], 0) + '°</div>' +
        '<div class="wx-d__rain">مطر ' + num(d.precipitation_probability_max[i], 0) + '%</div>' +
        '<div class="wx-d__wind">رياح ' + num(d.wind_speed_10m_max[i], 0) + ' كم/س</div>' +
        '</div>');
    }
    document.getElementById('wx-daily').innerHTML = out.join('');
  }

  function renderCards() {
    var box = document.getElementById('wx-places');
    box.innerHTML = PLACES.map(function (p) {
      var j = state.data[p.id];
      if (!j) return '<div class="wx-card is-load"><div class="wx-card__name">' + p.name + '</div><div class="wx-card__temp">…</div></div>';
      var c = j.current || {}, d = j.daily || {};
      return '<div class="wx-card' + (p.id === state.place.id ? ' is-on' : '') + '" data-id="' + p.id + '" role="button" tabindex="0">' +
        '<div class="wx-card__name">' + p.name + '</div>' +
        '<div class="wx-card__e">' + emo(c.weather_code) + '</div>' +
        '<div class="wx-card__temp">' + num(c.temperature_2m, 0) + '°</div>' +
        '<div class="wx-card__desc">' + desc(c.weather_code) + '</div>' +
        '<div class="wx-card__min">الصغرى ' + num((d.temperature_2m_min || [])[0], 0) + '° · رطوبة ' + num(c.relative_humidity_2m, 0) + '%</div>' +
        '<span class="wx-card__fav" data-area-btn="' + p.id + '" data-btn-class="fbtn--sm"></span>' +
        '</div>';
    }).join('');
    if (window.EZFollow && window.EZFollow.paintButtons) window.EZFollow.paintButtons();
    Array.prototype.forEach.call(box.querySelectorAll('.wx-card'), function (b) {
      b.addEventListener('click', function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest('[data-area-btn]')) return;
        var id = b.getAttribute('data-id');
        state.place = PLACES.filter(function (x) { return x.id === id; })[0];
        renderAll();
        if (window.__wxMap) { window.__wxMap.setView([state.place.lat, state.place.lon], 9); }
      });
    });
  }

  function renderAll() {
    var j = state.data[state.place.id];
    renderCards();
    if (j) { renderNow(state.place, j); renderHourly(j); renderDaily(j); }
  }

  function showError(msg) {
    var e = document.getElementById('wx-error');
    e.hidden = false;
    e.innerHTML = '<b>مش قادرين نجيب بيانات الطقس دلوقتي.</b> ' + (msg || '') +
      ' <span>جرّب تحديث الصفحة بعد شوية — مش بنعرض أرقام غير مؤكدة.</span>';
  }

  /* ---------- الرادار ---------- */
  function initRadar() {
    var el = document.getElementById('wx-radar');
    if (!el || typeof L === 'undefined') {
      var r = document.getElementById('wx-radar-fallback');
      if (r) r.hidden = false;
      return;
    }
    var map = L.map(el, { scrollWheelZoom: false, zoomControl: true }).setView([state.place.lat, state.place.lon], 9);
    window.__wxMap = map;
    /* شيل كلمة Leaflet الإنجليزية من ركن الخريطة (زياد بيرفض أي نص إنجليزي) */
    try { if (map.attributionControl) map.attributionControl.setPrefix(''); } catch (e) {}
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 12, attribution: '© أوبن ستريت ماب'
    }).addTo(map);
    PLACES.forEach(function (p) {
      L.circleMarker([p.lat, p.lon], { radius: 5, color: '#d19a12', weight: 2, fillColor: '#001a3f', fillOpacity: 1 })
        .addTo(map).bindTooltip(p.name, { permanent: false });
    });
    fetch('https://api.rainviewer.com/public/weather-maps.json', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var past = (j.radar && j.radar.past) || [];
        if (!past.length) throw new Error('no radar');
        var last = past[past.length - 1];
        // RainViewer مجانًا بيدّي بلاطات لحد zoom 7 — بنكبّرها فوق كده بدل ما تطلع «Not Supported»
        L.tileLayer(j.host + last.path + '/256/{z}/{x}/{y}/2/1_1.png', {
          opacity: 0.65, maxNativeZoom: 7, maxZoom: 12, attribution: 'رادار © رين فيوَر'
        }).addTo(map);
        var t = new Date(last.time * 1000);
        var lbl = document.getElementById('wx-radar-time');
        if (lbl) lbl.textContent = 'آخر صورة رادار: ' + hourAr(t.toISOString()) + ' بتوقيت القاهرة';
      })
      .catch(function () {
        var r = document.getElementById('wx-radar-fallback');
        if (r) { r.hidden = false; r.textContent = 'طبقة الرادار مش متاحة دلوقتي — الخريطة شغالة بدونها.'; }
      });
  }

  function boot() {
    if (!document.getElementById('wx-now')) return;
    initRadar();
    var jobs = PLACES.map(function (p) {
      return fetchPlace(p).then(function (j) { state.data[p.id] = j; }).catch(function () { state.data[p.id] = null; });
    });
    Promise.all(jobs).then(function () {
      if (!state.data[state.place.id]) { showError(''); }
      renderAll();
      setInterval(function () {
        if (document.hidden) return;
        PLACES.forEach(function (p) {
          fetchPlace(p).then(function (j) { state.data[p.id] = j; renderAll(); }).catch(function () {});
        });
      }, 600000);   // تحديث كل 10 دقايق
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
