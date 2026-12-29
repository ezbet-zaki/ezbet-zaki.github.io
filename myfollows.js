/* قسم «متابعاتي»: بيظهر بس لما الزائر يتابع فرق — آخر ماتش ونتيجته، الماتش الجاي،
   المباشر لو فيه، ترتيب الفريق في الدوري، وآخر خبر عنه. */
(function () {
  'use strict';
  var box = document.getElementById('my-follows');
  if (!box) return;

  function teamsList() {
    try {
      var F = window.EZFollow;
      return (F && F.teamsList && F.teamsList()) || [];
    } catch (e) { return []; }
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function norm(x) {
    return String(x || '').replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '')
      .replace(/[أإآا]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A]/g, '');
  }
  function letters(x) { var m = {}, o = []; norm(x).split('').forEach(function (c) { if (!m[c]) { m[c] = 1; o.push(c); } }); return o; }
  /* مطابقة اسم الفريق: مساواة بعد توحيد الحروف — مش تشابه حروف
     (التشابه كان بيخلي «الزمالك» يتطابق مع «أمازولو») */
  function bare(x) { return norm(x).replace(/^ال/, ''); }
  var ALIAS = {
    'اهليطرابلس': 'اهلي طرابلس', 'الجيش': 'طلائع الجيش'
  };
  function same(a, b) {
    var A = ALIAS[bare(a)] || bare(a), B = ALIAS[bare(b)] || bare(b);
    if (!A || !B) return false;
    return A === B;
  }
  function logoFor(name) {
    var L = window.EZLOGOS || {};
    if (L[name]) return L[name];
    for (var k in L) {
      if (Object.prototype.hasOwnProperty.call(L, k) && (k.indexOf(name) > -1 || name.indexOf(k) > -1)) return L[k];
    }
    return '';
  }
  function initials(n) {
    var w = String(n || '').replace(/^ال/, '').trim().split(/\s+/);
    return ((w[0] || '')[0] || '') + ((w[1] || '')[0] || '');
  }
  function timeAr(ts) {
    try { return new Date(ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }).replace(/\u200f/g, ''); }
    catch (e) { var d = new Date(ts); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  }
  function dateAr(ts) {
    try { return new Date(ts).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }).replace(/\u200f/g, ''); }
    catch (e) { return ''; }
  }

  /* كل الماتشات اللي الصفحة حمّلتها وبتخزنها في المتصفح */
  function cachedMatches() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf('ezfb:day:') !== 0) continue;
        var v = null;
        try { v = JSON.parse(localStorage.getItem(k)); } catch (e) { continue; }
        (v && v.list || []).forEach(function (m) { if (m && (m.home || m.away)) out.push(m); });
      }
    } catch (e) {}
    return out;
  }

  function matchRow(m, kind) {
    var hs = m.hs == null ? '' : m.hs, as = m.as == null ? '' : m.as;
    var when = dateAr(m.kickoff);
    /* النتيجة بتتقري كنتيجة واحدة: اسم الفريق ونتيجته، شرطة، نتيجة التاني واسمه.
       ممنوع رقمين فوق بعض وممنوع «2 - 0» كنص واحد (بيتقري مقلوب في RTL) */
    if (kind !== 'pre') {
      return '<div class="myf__m">' +
        '<div class="myf__mres">' +
        '<span class="myf__ts"><span class="myf__tn">' + esc(m.home) + '</span><b class="myf__g">' + esc(hs) + '</b></span>' +
        '<span class="myf__sep" aria-hidden="true">—</span>' +
        '<span class="myf__ts myf__ts--a"><b class="myf__g">' + esc(as) + '</b><span class="myf__tn">' + esc(m.away) + '</span></span>' +
        '</div>' +
        (kind === 'in' ? '<div class="myf__msc is-live">مباشر دلوقتي</div>' : '') +
        (when ? '<div class="myf__mwhen">' + esc(when) + '</div>' : '') +
        '</div>';
    }
    return '<div class="myf__m">' +
      '<div class="myf__mteams">' + esc(m.home) + ' × ' + esc(m.away) + '</div>' +
      '<div class="myf__msc">' + esc(timeAr(m.kickoff)) + '</div>' +
      (when ? '<div class="myf__mwhen">' + esc(when) + '</div>' : '') +
      '</div>';
  }

  var IC_CAL = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/>'
    + '<path d="M8 3v4M16 3v4M3 11h18"/></svg>';
  var IC_PIN = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/>'
    + '<circle cx="12" cy="10" r="2.6"/></svg>';
  var IC_CUP = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/>'
    + '<path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3M10 19h4M9 21h6"/></svg>';

  function teamChip(name, logo) {
    var lg = logo || logoFor(name);
    return '<span class="myf__ntm">' +
      (lg ? '<img class="myf__nlg" src="' + esc(lg) + '" alt="" width="28" height="28" loading="lazy">'
          : '<span class="myf__nlg myf__nlg--ph">' + esc(initials(name)) + '</span>') +
      '<span class="myf__nnm">' + esc(name) + '</span></span>';
  }

  /* بلوك «الماتش القادم»: البطولة + التاريخ والساعة + الاستاد + الفريق المنافس وشعاراته */
  function nextBlock(m, team) {
    var homeIsMine = same(m.home, team);
    var opp = homeIsMine ? m.away : m.home;
    var myLogo = logoFor(team) || (homeIsMine ? m.homeLogo : m.awayLogo);
    var oppLogo = (homeIsMine ? m.awayLogo : m.homeLogo) || logoFor(opp);
    var when = dateAr(m.kickoff), clock = timeAr(m.kickoff);
    var comp = (m.comp || '').trim();
    var venue = (m.venue || '').trim();
    var rows = '';
    rows += '<div class="myf__nmeta">' + IC_CUP + '<span>' + (comp ? esc(comp) : 'البطولة لسه ماتحددتش') + '</span></div>';
    rows += '<div class="myf__nmeta">' + IC_CAL + '<span>' + esc(when) + (clock ? ' — ' + esc(clock) : '') + '</span></div>';
    rows += '<div class="myf__nmeta">' + IC_PIN + '<span>' + (venue ? esc(venue) : 'المكان لسه ماتحددش') + '</span></div>';
    return '<div class="myf__next">' +
      '<div class="myf__nt">' + teamChip(team, myLogo) +
      '<span class="myf__nvs">ضد</span>' + teamChip(opp, oppLogo) + '</div>' + rows + '</div>';
  }

  function render() {
    var teams = teamsList();
    var tabOn = document.querySelector('.sb-tab.is-on[data-v="follows"]');
    if (!teams.length) {
      box.innerHTML = '<div class="myf__empty">لسه مفيش فرق بتتابعها. دوس «متابعة» تحت أي فريق وهتلاقيه هنا.</div>';
      box.hidden = !tabOn;
      return;
    }
    box.hidden = !tabOn;
    box.innerHTML = '<div class="myf__grid" id="myf-grid">' +
      teams.slice(0, 6).map(function (t) {
        return '<div class="myf__card" data-team="' + esc(t) + '"><div class="myf__hd">' +
          (logoFor(t) ? '<img class="myf__lg" src="' + esc(logoFor(t)) + '" alt="" width="34" height="34" loading="lazy">' : '<span class="myf__lg myf__lg--ph">' + esc(initials(t)) + '</span>') +
          '<span class="myf__nm">' + esc(t) + '</span>' +
          '<button type="button" class="myf__off" data-team-follow="' + esc(t) + '" data-force="off">إلغاء المتابعة</button></div><div class="myf__bd">بنحمّل بيانات الفريق…</div></div>';
      }).join('') + '</div>';

    var all = cachedMatches();
    var now = Date.now();
    Promise.all([
      fetch('egypt.json?t=' + Math.floor(now / 300000)).then(function (r) { return r.json(); }).catch(function () { return {}; }),
      fetch('news.json?t=' + Math.floor(now / 300000)).then(function (r) { return r.json(); }).catch(function () { return {}; }),
      fetch('caf.json?t=' + Math.floor(now / 300000)).then(function (r) { return r.json(); }).catch(function () { return {}; })
    ]).then(function (res) {
      var eg = res[0] || {}, nw = res[1] || {}, cf = res[2] || {};
      /* ماتشات caf.json بتغطي الأيام الجاية كمان، مش بس اللي اتفتحت في التبويبات */
      (cf.matches || []).forEach(function (m) {
        if (!m || !m.date) return;
        var t = new Date(m.date).getTime();
        all.push({ home: m.home, away: m.away, kickoff: m.date, comp: m.comp,
          venue: m.venue || '', homeLogo: m.homeLogo || '', awayLogo: m.awayLogo || '',
          round: m.round || '',
          state: t > Date.now() ? 'pre' : 'post', hs: m.hs, as: m.as });
      });
      var items = nw.stories || nw.items || nw.news || (Array.isArray(nw) ? nw : []);
      teams.slice(0, 6).forEach(function (t) {
        var card = box.querySelector('[data-team="' + t.replace(/"/g, '\\"') + '"] .myf__bd');
        if (!card) return;
        var mine = all.filter(function (m) { return same(m.home, t) || same(m.away, t); });
        var live = mine.filter(function (m) { return m.state === 'in'; })[0];
        var done = mine.filter(function (m) { return m.state === 'post' && m.hs != null && m.as != null; })
          .sort(function (a, b) { return new Date(b.kickoff) - new Date(a.kickoff); })[0];
        var next = mine.filter(function (m) { return m.state === 'pre' && new Date(m.kickoff).getTime() >= now - 600000; })
          .sort(function (a, b) { return new Date(a.kickoff) - new Date(b.kickoff); })[0];
        var row = null;
        (eg.standings || []).forEach(function (s) { if (!row && same(s.team, t)) row = s; });
        var news = null;
        (items || []).forEach(function (n) {
          if (news) return;
          var txt = String(n.title || n.t || '') + ' ' + String(n.excerpt || n.desc || '');
          if (txt.indexOf(t) > -1 || txt.indexOf(bare(t)) > -1) news = n;
        });
        var h = '';
        if (live) h += '<div class="myf__lbl">مباشر دلوقتي</div>' + matchRow(live, 'in');
        h += '<div class="myf__lbl">الماتش القادم</div>' +
          (next ? nextBlock(next, t) : '<div class="myf__next myf__next--none">لسه ماتحددش</div>');
        if (done) h += '<div class="myf__lbl">آخر ماتش</div>' + matchRow(done, 'post');
        if (row) h += '<div class="myf__lbl">ترتيبه في الدوري</div><div class="myf__st">المركز ' + row.rank +
          ' — ' + row.points + ' نقطة من ' + row.played + ' ماتش</div>';
        if (news) {
          var link = news.url || news.link || (news.slug ? 'news-' + news.slug + '.html' : (news.id ? 'news-' + news.id + '.html' : ''));
          h += '<div class="myf__lbl">آخر خبر عنه</div><div class="myf__news">' +
            (link ? '<a href="' + esc(link) + '">' + esc(news.title || news.t || '') + '</a>' : esc(news.title || news.t || '')) + '</div>';
        }
        if (!h) h = '<div class="myf__empty">مفيش ماتشات أو أخبار للفريق ده في آخر أيام.</div>';
        card.innerHTML = h;
      });
    }).catch(function () {});
  }

  window.EZMyFollows = { render: render };
  window.addEventListener('EZFollowChanged', render);
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-team-follow],[data-fav]') : null;
    if (b) setTimeout(render, 400);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else setTimeout(render, 900);
  setTimeout(render, 4000);
})();
