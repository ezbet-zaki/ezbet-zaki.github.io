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
    return url;
  }

  function render(list) {
    if (!list || !list.length) { box.innerHTML = ''; box.style.display = 'none'; return; }
    box.style.display = '';
    box.innerHTML = list.slice(0, 2).map(function (m) {
      var live = m.state === 'in';
      var badge = live ? ('<span class="ezls__live"><i></i>مباشر' + (m.clock ? ' د ' + esc(m.clock) : '') + '</span>')
        : '<span class="ezls__ft">انتهت</span>';
      var hs = m.hs === '' ? '' : '<b class="ezls__g" dir="ltr">' + esc(m.hs) + '</b>';
      var as = m.as === '' ? '' : '<b class="ezls__g" dir="ltr">' + esc(m.as) + '</b>';
      return '<a class="ezls__card' + (live ? ' is-live' : '') + '" href="' + esc(m.link) + '">' +
        badge +
        '<span class="ezls__team"><img src="' + esc(logo(m.homeId)) + '" alt="" loading="lazy"><span dir="auto">' + esc(ar(m.home)) + '</span>' + hs + '</span>' +
        '<span class="ezls__vs">×</span>' +
        '<span class="ezls__team"><img src="' + esc(logo(m.awayId)) + '" alt="" loading="lazy"><span dir="auto">' + esc(ar(m.away)) + '</span>' + as + '</span>' +
        '<span class="ezls__go">التفاصيل ←</span></a>';
    }).join('');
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
    Promise.all([fromEspn(), fromCaf()]).then(function (r) {
      var espn = r[0] || [], caf = r[1] || [];
      /* الأسماء العربية والشعارات من فيل جول لما نفس الماتش موجود (بفرق وقت ±25 دقيقة) */
      espn.forEach(function (m) {
        var t = new Date(m.kickoff).getTime();
        if (!isFinite(t)) return;
        var hitCaf = null;
        caf.forEach(function (c) {
          if (hitCaf) return;
          var tc = new Date(c.kickoff).getTime();
          if (isFinite(tc) && Math.abs(tc - t) < 25 * 60000) hitCaf = c;
        });
        if (hitCaf) {
          m.home = hitCaf.home; m.away = hitCaf.away;
          m.homeLogo = hitCaf.homeLogo || ''; m.awayLogo = hitCaf.awayLogo || '';
        }
      });
      var all = espn.concat(caf);
      var seen = {};
      var list = [];
      all.forEach(function (m) {
        var k = seenKey(m);
        if (seen[k]) return;
        seen[k] = 1;
        list.push(m);
      });
      list.sort(function (a, b) { return (a.state === 'in' ? 0 : 1) - (b.state === 'in' ? 0 : 1); });
      render(list);
    }).catch(function () {});
  }

  window.EZLS = { render: render };
  tick();
  setInterval(tick, 60000);
})();
