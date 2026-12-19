/* شريط الماتش المباشر في الصفحة الرئيسية — بيظهر بس لما الأهلي/الزمالك/بيراميدز/منتخب مصر بيلعبوا */
(function () {
  'use strict';
  var box = document.getElementById('ezlive');
  if (!box) return;

  var TARGETS = [
    { ar: 'الأهلي', keys: ['al ahly', 'ahly', 'الأهلي', 'الاهلي'] },
    { ar: 'الزمالك', keys: ['zamalek', 'الزمالك'] },
    { ar: 'بيراميدز', keys: ['pyramids', 'بيراميدز'] },
    { ar: 'منتخب مصر', keys: ['egypt', 'مصر'] }
  ];
  var FINAL_SHOW_MS = 30 * 60 * 1000;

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

  function render(list) {
    if (!list || !list.length) { box.innerHTML = ''; box.style.display = 'none'; return; }
    box.style.display = '';
    box.innerHTML = list.slice(0, 2).map(function (m) {
      var live = m.state === 'in';
      var F = window.EZFollow;
      function logoImg(name, url) {
        return '<span class="ezls__logo" aria-hidden="true">' + esc(initials(name)) + '</span>' +
          (url ? '<img class="ezls__img" src="' + esc(logo(url)) + '" data-remote="' + esc(url) + '" alt="" loading="lazy">' : '');
      }
      function side(name, url) {
        return '<span class="ezls__side">' + logoImg(name, url) + '<span class="ezls__nm" dir="auto">' + esc(name) + '</span></span>';
      }
      function fbtn(label, on, attr) {
        return '<button type="button" class="ezls__fbtn' + (on ? ' is-on' : '') + '" ' + attr + '>' + esc(label) + '</button>';
      }
      var payload = esc(JSON.stringify({ id: m.id, home: m.home, away: m.away, date: m.kickoff || '', comp: m.comp || '', homeLogo: m.homeLogo || '', awayLogo: m.awayLogo || '' }));
      var mOn = F ? F.hasMatch(m.id) : false;
      var hOn = (F && m.home) ? F.hasTeam(m.home) : false;
      var aOn = (F && m.away) ? F.hasTeam(m.away) : false;
      var mid = '<span class="ezls__mid">' +
        (live ? '<span class="ezls__live"><i></i>مباشر</span>' : '<span class="ezls__ft">النتيجة النهائية</span>') +
        '<span class="ezls__score" dir="ltr">' +
          '<span class="ezls__sc">' + logoImg(m.home, m.homeLogo) + '<b>' + esc(m.hs === '' ? '0' : m.hs) + '</b></span>' +
          '<i>–</i>' +
          '<span class="ezls__sc"><b>' + esc(m.as === '' ? '0' : m.as) + '</b>' + logoImg(m.away, m.awayLogo) + '</span>' +
        '</span>' +
        (live ? '<span class="ezls__min">' + (m.clock ? 'د ' + esc(String(m.clock).replace(/[\u2019']/g, '')) : '') + '</span>' : '') +
        '</span>';
      var btns = '<span class="ezls__btns">' +
        fbtn(hOn ? '✓ ' + m.home : 'متابعة ' + m.home, hOn, 'data-team-follow="' + esc(m.home) + '"') +
        fbtn(mOn ? 'متابَع ✓' : 'متابعة الماتش', mOn, 'data-fav="' + payload + '"') +
        fbtn(aOn ? '✓ ' + m.away : 'متابعة ' + m.away, aOn, 'data-team-follow="' + esc(m.away) + '"') +
        '</span>';
      return '<div class="ezls__card' + (live ? ' is-live' : '') + '">' +
        '<a class="ezls__row" href="' + esc(m.link) + '">' + side(m.home, m.homeLogo) + mid + side(m.away, m.awayLogo) + '</a>' +
        btns + '</div>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('img.ezls__img'), function (img) {
      function hideBadge() {
        var prev = img.previousElementSibling;
        if (prev && prev.className === 'ezls__logo') prev.style.display = 'none';
      }
      img.addEventListener('load', hideBadge);
      if (img.complete && img.naturalWidth > 0) hideBadge();
      img.addEventListener('error', function () {
        var r = img.getAttribute('data-remote') || '';
        if (r && img.src.indexOf('logos/teams') > -1) { img.src = (r.indexOf('//') === 0 ? 'https:' + r : r); img.removeAttribute('data-remote'); return; }
        if (img.parentNode) img.parentNode.removeChild(img);
      });
      if (img.complete && img.naturalWidth === 0 && img.parentNode) img.parentNode.removeChild(img);
    });
  }

  function jget(u) {
    return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  function fromEspn() {
    var d = new Date();
    var ymd = d.toISOString().slice(0, 10).replace(/-/g, '');
    var slugs = ['caf.champions', 'caf.confed', 'all'];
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
          if (!hit(hn) && !hit(an)) return;
          var st = ((c.status || ev.status || {}).type || {});
          var state = st.state === 'in' ? 'in' : (st.state === 'post' ? 'post' : 'pre');
          if (state === 'pre') return;
          if (state === 'post') {
            var done = new Date(ev.date || c.date || 0).getTime() + 115 * 60000;
            if (!isFinite(done) || Date.now() - done > FINAL_SHOW_MS) return;
          }
          out.push({
            state: state,
            hs: h.score == null ? '' : String(h.score),
            as: a.score == null ? '' : String(a.score),
            clock: (c.status || {}).displayClock || '',
            home: hn, away: an,
            kickoff: ev.date || c.date || '',
            homeId: (h.team || {}).id || '', awayId: (a.team || {}).id || '',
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
          state: m.status === 'in' ? 'in' : 'post',
          hs: m.hs == null ? '' : String(m.hs), as: m.as == null ? '' : String(m.as),
          clock: m.minute || '', home: m.home, away: m.away,
          homeLogo: m.homeLogo || '', awayLogo: m.awayLogo || '',
          kickoff: m.date || '',
          link: 'match.html?fg=' + encodeURIComponent(m.id)
        });
      });
      return out;
    });
  }

  function seenKey(m) { return (m.home + '|' + m.away); }

  function tick() {
    Promise.all([fromEspn(), cafAll()]).then(function (r) {
      var espn = r[0] || [], caf = r[1] || [];
      /* الأسماء العربية والشعارات من فيل جول لنفس الماتش (بفرق وقت ±25 دقيقة) */
      espn.forEach(function (m) {
        var t = new Date(m.kickoff).getTime();
        if (!isFinite(t)) return;
        var hitCaf = null;
        caf.forEach(function (c) {
          if (hitCaf) return;
          var tc = new Date(c.date).getTime();
          if (isFinite(tc) && Math.abs(tc - t) < 25 * 60000) hitCaf = c;
        });
        if (hitCaf) {
          m.home = hitCaf.home; m.away = hitCaf.away;
          m.homeLogo = hitCaf.homeLogo || ''; m.awayLogo = hitCaf.awayLogo || '';
        }
      });
      var list = espn.slice();
      caf.forEach(function (m) {
        if (m.status === 'pre') return;
        if (m.status === 'post') {
          var done = new Date(m.date || 0).getTime() + 115 * 60000;
          if (!isFinite(done) || Date.now() - done > FINAL_SHOW_MS) return;
        }
        if (!hit(m.home) && !hit(m.away)) return;
        var dup = list.some(function (x) {
          var t1 = new Date(x.kickoff || 0).getTime(), t2 = new Date(m.date || 0).getTime();
          return isFinite(t1) && isFinite(t2) && Math.abs(t1 - t2) < 25 * 60000;
        });
        if (dup) return;
        list.push({
          state: m.status === 'in' ? 'in' : 'post',
          hs: m.hs == null ? '' : String(m.hs), as: m.as == null ? '' : String(m.as),
          clock: m.minute || '', home: m.home, away: m.away,
          homeLogo: m.homeLogo, awayLogo: m.awayLogo, kickoff: m.date,
          link: 'match.html?fg=' + encodeURIComponent(m.id)
        });
      });
      list.sort(function (a, b) { return (a.state === 'in' ? 0 : 1) - (b.state === 'in' ? 0 : 1); });
      render(list);
    }).catch(function () {});
  }

  window.EZLS = { render: render };
  tick();
  setInterval(tick, 60000);
})();
