/* صفحة تفاصيل الماتش — كل البيانات من ESPN (ملخص الماتش)، والأسماء العربية من scoreboard.js */
(function () {
  'use strict';
  var box = document.getElementById('mp');
  if (!box) return;
  var S = window.EZSports || {};
  var teamAr = S.teamAr || function (n) { return n || ''; };
  var compAr = S.compAr || function () { return ''; };
  var timeAr = S.timeAr || function () { return ''; };
  var dateAr = S.dateAr || function () { return ''; };

  var q = new URLSearchParams(location.search);
  var id = q.get('id');
  var lgParam = q.get('l') || '';

  var VENUES = {
    'cairo international stadium': 'استاد القاهرة الدولي',
    'june 30 stadium': 'ستاد 30 يونيو',
    '30 june stadium': 'ستاد 30 يونيو',
    'borg el arab stadium': 'استاد برج العرب',
    'alexandria stadium': 'استاد الإسكندرية',
    'cairo stadium': 'استاد القاهرة الدولي',
    'petro sport stadium': 'استاد بتروسبورت',
    'osman ahmed osman stadium': 'استاد عثمان أحمد عثمان',
    'air defence stadium': 'استاد الدفاع الجوي',
    'al salam stadium': 'استاد السلام'
  };
  function venueAr(v) {
    var k = String(v || '').toLowerCase().trim();
    return VENUES[k] || v || '';
  }

  var POS = {
    'G':'حارس','GK':'حارس','CD':'قلب دفاع','CB':'قلب دفاع','CD-L':'قلب دفاع أيسر','CD-R':'قلب دفاع أيمن',
    'LB':'ظهير أيسر','RB':'ظهير أيمن','LWB':'ظهير أيسر','RWB':'ظهير أيمن','DM':'وسط مدافع','CDM':'وسط مدافع',
    'CM':'وسط','CM-L':'وسط أيسر','CM-R':'وسط أيمن','AM':'صانع ألعاب','AM-L':'صانع ألعاب أيسر','AM-R':'صانع ألعاب أيمن',
    'LM':'جناح أيسر','RM':'جناح أيمن','LW':'جناح أيسر','RW':'جناح أيمن','F':'مهاجم','CF':'مهاجم',
    'CF-L':'مهاجم أيسر','CF-R':'مهاجم أيمن','ST':'مهاجم','SS':'مهاجم ثاني','M':'وسط','D':'مدافع'
  };
  function posAr(code) {
    var c = String(code || '').toUpperCase().trim();
    if (!c) return '';
    if (POS[c]) return POS[c];
    var base = c.replace(/-[LR]$/, '');
    if (POS[base]) return POS[base];
    return '';
  }

  /* تحويل صوتي للأسماء اللاتينية اللي مش في القاموس */
  var TR = [
    ['tch','تش'],['sch','ش'],['sh','ش'],['ch','تش'],['th','ث'],['kh','خ'],['gh','غ'],['ph','ف'],
    ['ou','و'],['oo','و'],['ee','ي'],['ea','ي'],['ai','اي'],['ay','اي'],['ei','ي'],['ie','ي'],
    ['ck','ك'],['qu','كو'],['ll','ل'],['ss','س'],['tt','ت'],['nn','ن'],['mm','م'],['pp','ب'],['rr','ر'],['dd','د'],['bb','ب'],['gg','ج'],['ff','ف'],
    ['a','ا'],['b','ب'],['c','ك'],['d','د'],['e','ي'],['f','ف'],['g','ج'],['h','ه'],['i','ي'],['j','ج'],
    ['k','ك'],['l','ل'],['m','م'],['n','ن'],['o','و'],['p','ب'],['q','ق'],['r','ر'],['s','س'],['t','ت'],
    ['u','و'],['v','ف'],['w','و'],['x','كس'],['y','ي'],['z','ز']
  ];
  function translitWord(w) {
    var out = '', low = w.toLowerCase(), i = 0;
    while (i < low.length) {
      var hit = false;
      for (var k = 0; k < TR.length; k++) {
        var src = TR[k][0];
        if (low.substr(i, src.length) === src) { out += TR[k][1]; i += src.length; hit = true; break; }
      }
      if (!hit) i++;
    }
    return out;
  }
  function translit(name) {
    var s2 = String(name || '').replace(/[’']/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s2) return '';
    return s2.split(' ').map(translitWord).filter(Boolean).join(' ');
  }

  function nameAr(n) {
    var k = String(n == null ? '' : n).trim();
    if (!k) return '';
    if (PLAYERS[k]) return PLAYERS[k];
    var low = k.toLowerCase();
    for (var key in PLAYERS) { if (key.toLowerCase() === low) return PLAYERS[key]; }
    return /^[\x00-\x7F]+$/.test(k) ? translit(k) : k;
  }

  /* أسماء اللاعبين بالعربي (المصدر بيدي أسماء لاتينية) */
  var PLAYERS = {"Mohamed Awad": "محمد عواد", "Omar Gaber": "عمر جابر", "Mahmoud El-Wensh": "محمود الونش", "Mohamed Ismail": "محمد إسماعيل", "Ahmed Fatouh": "أحمد فتوح", "Abdallah Said": "عبد الله السعيد", "Nasser Maher": "ناصر ماهر", "Mahmoud Gehad": "محمود جهاد", "Mohamed Shehata": "محمد شحاتة", "Ahmed Sherif": "أحمد شريف", "Chico Banza": "شيكو بانزا", "Mohamed El Sayed": "محمد السيد", "Hossam Ashraf": "حسام أشرف", "Ahmed Rabie": "أحمد ربيع", "Mahdy Soliman": "مهدي سليمان", "El Sayed Osama": "السيد أسامة", "Mohamed Farag": "محمد فرج", "Ahmed Esho": "أحمد عيشو", "Oday Dabbagh": "عدي الدباغ", "Stephane Aziz Ki": "ستيفاني عزيز كي", "Clement Mzize": "كليمنت مزيزي", "Dickson Job": "ديكسون جوب", "Duke Abuya": "دوك أبويا", "Mudathiri Yahya": "موداثيري يحيى", "Housseine Zakouani": "حسين زاكواني", "Ibrahim Hamad": "إبراهيم حمد", "Kouassi Attohoula": "كواسي أتوهولا", "Peter Shalulile": "بيتر شالوليل", "Bakari Mwamnyeto": "بيكاري موامنيتو", "Aziz Andabwile": "عزيز أندابويل", "Hussein Masaranga": "حسين ماسارانجا", "Ibrahim Kazimoto": "إبراهيم كازيموتو", "Juma Issa Abushiri": "جوما عيسى أبوشيري", "Selemani Mwalimu": "سليماني مواليمو", "Abdutwalib Mshery": "عبد التواب مشري", "Edson Erick Mwijage": "إدسون إريك مويجاجي", "Fred Ngoma": "فريد نجوما", "Issaka Boka": "إيساكا بوكا", "Ahmed El Shenawy": "أحمد الشناوي", "Ahmed Samy": "أحمد سامي", "Mahmoud Marei": "محمود ماري", "Mohamed Chibi": "محمد الشيبي", "Karim Hafez": "كريم حافظ", "Walid El Karti": "وليد الكرتي", "Mohanad Lashin": "مهند لاشين", "Mostafa Fathi": "مصطفى فتحي", "Mostafa Zico": "مصطفى زيكو", "Ahmed El Moctar": "أحمد المختار", "Mohammed Rawa": "محمد راوة", "Salaheldin Adil": "صلاح الدين عادل", "Farid Ouédraogo": "فريد ويدراوغو", "Aprocius Petrus": "أبروسيوس بيتروس", "Ernest Luzolo": "إرنست لوزولو", "Steve Ebuela": "ستيف إيبويلا", "Adama Coulibaly": "أداما كوليبالي", "Ivan Jordan Nana": "إيفان جوردان نانا", "Mustafa Karshoum": "مصطفى كرشوم", "Yaser Awad Boshara": "ياسر عوض بوشارة", "Mohamed Abdel Rahman": "محمد عبد الرحمن", "Mohamed Mustafa": "محمد مصطفى", "Mahmoud Saber": "محمود صابر", "Ahmed Atef": "أحمد عاطف", "Ahmed Radwan": "أحمد رضوان", "Eyad El Askalany": "إياد الأسقلاني", "Mahmoud Gad": "محمود جاد", "Odeh Fakhoury": "عودة فاخوري", "Haman Mandjan": "هامان مانجان", "Sunday Adetunji": "صنداي أديتونجي", "Ansumana Samura": "أنسومانا سامورا", "Babé Diarra": "بابي ديارا", "Kamaradini Mamudu": "كاماراديني مامودو", "Abdel Raouf": "عبد الرؤوف", "Abdelrahman Magdy": "عبد الرحمن مجدي", "Youssef Ibrahim Obama": "يوسف إبراهيم أوباما", "Ahmed M'Bareck": "أحمد امبارك", "Hamed Mohamed Mahmoud Hamdan": "حامد محمد محمود حمدان", "Mohamed Hussein": "محمد حسين"};
  function playerAr(n) {
    var k = String(n == null ? '' : n).trim();
    if (PLAYERS[k]) return PLAYERS[k];
    var low = k.toLowerCase();
    for (var key in PLAYERS) {
      if (key.toLowerCase() === low) return PLAYERS[key];
    }
    return k;
  }

  var ALIAS_MP = { 'بيراميدز': 'بيراميدز (الأهرام)' };
  function aliasMp(n) { var k = String(n == null ? '' : n).trim(); return ALIAS_MP[k] || n; }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function back() { return '<a class="mp__back" href="sports.html">→ صفحة الرياضة</a>'; }

  /* زراير المتابعة: الماتش + الفريقين */
  /* زراير المتابعة في صفحة الماتش: الماتش + كل فريق باسمه */
  /* أزرار المتابعة جوه بلوك النتيجة: زرار تحت كل شعار + زرار الماتش في النص */
  function followParts(o) {
    var F = window.EZFollow;
    if (!F) return { h: '', a: '', m: '' };
    function btn(label, on, attr, extra) {
      return '<button type="button" class="mp__fbtn' + (extra || '') + (on ? ' is-on' : '') + '" ' + attr + '>' + esc(label) + '</button>';
    }
    var payload = esc(JSON.stringify({ id: o.id, home: o.home || '', away: o.away || '', date: o.date || '', comp: o.comp || '', homeLogo: o.hLogo || '', awayLogo: o.aLogo || '' }));
    var mOn = F.hasMatch(o.id, o);
    return {
      h: o.home ? btn(F.hasTeam(o.home) ? '✓ متابعة' : 'متابعة', F.hasTeam(o.home), 'data-team-follow="' + esc(o.home) + '" data-off="متابعة" aria-label="متابعة ' + esc(o.home) + '"', ' mp__fbtn--team') : '',
      a: o.away ? btn(F.hasTeam(o.away) ? '✓ متابعة' : 'متابعة', F.hasTeam(o.away), 'data-team-follow="' + esc(o.away) + '" data-off="متابعة" aria-label="متابعة ' + esc(o.away) + '"', ' mp__fbtn--team') : '',
      m: (o.state === 'post') ? '' : btn(mOn ? 'متابَع ✓' : 'متابعة الماتش', mOn, 'data-fav="' + payload + '" data-off="متابعة الماتش" aria-label="متابعة الماتش"', ' mp__fbtn--match')
    };
  }

  function followBar(o) {
    var F = window.EZFollow;
    if (!F) return '';
    function btn(label, on, attr) {
      return '<button type="button" class="mp__fbtn' + (on ? ' is-on' : '') + '" ' + attr + '>' + esc(label) + '</button>';
    }
    var payload = esc(JSON.stringify({ id: o.id, home: o.home || '', away: o.away || '', date: o.date || '', comp: o.comp || '', homeLogo: o.hLogo || '', awayLogo: o.aLogo || '' }));
    var mOn = F.hasMatch(o.id, o);
    var h = '<div class="mp__follow">';
    if (o.state !== 'post') {
      h += btn(mOn ? 'متابَع ✓' : 'متابعة الماتش', mOn, 'data-fav="' + payload + '" data-off="متابعة الماتش" aria-label="متابعة الماتش"');
    }
    if (o.home) {
      var hon = F.hasTeam(o.home);
      h += btn(hon ? '✓ متابعة' : 'متابعة', hon, 'data-team-follow="' + esc(o.home) + '" data-off="متابعة" aria-label="متابعة ' + esc(o.home) + '"');
    }
    if (o.away) {
      var aon = F.hasTeam(o.away);
      h += btn(aon ? '✓ متابعة' : 'متابعة', aon, 'data-team-follow="' + esc(o.away) + '" data-off="متابعة" aria-label="متابعة ' + esc(o.away) + '"');
    }
    h += '</div>';
    return h;
  }


  /* ماتشات فيل جول (أفريقيا والدوري المصري): بياناتها من caf.json */
  var fgId = q.get('fg');
  if (fgId) { renderFg(fgId); return; }

  if (!id) {
    box.innerHTML = '<div class="mp__err">مفيش ماتش محدد.' + back() + '</div>';
    return;
  }

  fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/all/summary?event=' + encodeURIComponent(id), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d) throw new Error('no data');
      return fetch('caf.json?t=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (j) { render(d, (j && j.matches) || []); });
    })
    .catch(function (e) {
      try { window.__mpErr = String((e && e.stack) || e); } catch (x) {}
      box.innerHTML = '<div class="mp__err">مقدرناش نجيب تفاصيل الماتش دلوقتي. جرّب تحديث الصفحة.' + back() + '</div>';
    });

  /* بادج بحروف الفريق لما الشعار مش متاح */
  function initials(name) {
    var s = String(name == null ? '' : name).replace(/\u0640/g, '').replace(/[.,()\[\]]/g, ' ')
      .replace(/\s+/g, ' ').trim();
    if (!s) return '؟';
    var w = s.split(' ').filter(Boolean);
    var lat = /^[A-Za-z0-9]/.test(s);
    if (w.length > 1) {
      var a = w[0].charAt(0), b = w[1].charAt(0);
      return lat ? (a + b).toUpperCase() : a + b;
    }
    return lat ? s.slice(0, 2).toUpperCase() : s.charAt(0);
  }

  /* شعارات الفرق متحمّلة على الموقع (logos/teams) */
  function localLogo(u) {
    if (!u) return '';
    var m = /\/Photos\/Team\/Medium\/(\d+)\.png/.exec(u);
    if (m) return 'logos/teams/fg-' + m[1] + '.png';
    m = /\/soccer\/500\/(\d+)\.png/.exec(u);
    if (m) return 'logos/teams/espn-' + m[1] + '.png';
    return u;
  }

  function logo(t, name) {
    var nm = String(name == null ? '' : name);
    if (!t) return '<span class="mp__logo mp__logo--ph" dir="auto">' + esc(initials(nm)) + '</span>';
    var u = t._logo || t.logo || (t.logos && t.logos[0] && t.logos[0].href) || (t.id ? 'https://a.espncdn.com/i/teamlogos/soccer/500/' + t.id + '.png' : '');
    var remote = u;
    u = localLogo(u);
    if (!u) return '<span class="mp__logo mp__logo--ph" dir="auto">' + esc(initials(nm)) + '</span>';
    return '<img class="mp__logo" data-nm="' + esc(nm) + '" data-remote="' + esc(remote || '') + '" src="' + esc(u) + '" alt="" loading="lazy">';
  }

  /* اسم الفريق جوه حدث (هدف/بطاقة) مع شعاره لو متاح */
  function evTeam(team) {
    if (!team) return '';
    var src = '';
    try {
      var L = window.EZLOGOS || {};
      if (L[team]) src = L[team];
      else {
        for (var k in L) {
          if (Object.prototype.hasOwnProperty.call(L, k) && (k === team || k.indexOf(team) > -1 || team.indexOf(k) > -1)) { src = L[k]; break; }
        }
      }
    } catch (e) {}
    return (src ? '<img class="mp__evlg" src="' + esc(src) + '" alt="" width="20" height="20" loading="lazy">' : '') + esc(team);
  }

  /* التشكيلات: بنفس الشكل في صفحة ESPN وفي صفحة فيل جول لما نلاقي مصدر تاني */
  function lineupsHtml(rosters, state) {
    var list = (rosters || []).filter(function (r) { return (r.roster || []).length; });
    var head = '<div class="mp__sec"><h3>التشكيل</h3>';
    if (!list.length) {
      return head + '<p class="mp__note">' +
        (state === 'pre' ? 'التشكيل هيتعلن قبل الماتش.' : 'التشكيل مش متاح من المصدر للماتش ده.') + '</p></div>';
    }
    return head + '<div class="mp__lineups">' + list.map(function (r) {
      var roster = (r.roster || []);
      var starters = roster.filter(function (p) { return p.starter; });
      var subs = roster.filter(function (p) { return !p.starter; });
      var formation = r.formation || '';
      function li(p) {
        var nm = nameAr((p.athlete && (p.athlete.displayName || p.athlete.shortName)) || '');
        var no = p.jersey || '';
        var pos = posAr((p.position && p.position.abbreviation) || '');
        return '<li>' + (no ? '<span class="mp__num">' + esc(no) + '</span>' : '') + esc(nm) + (pos ? ' <em>' + esc(pos) + '</em>' : '') + '</li>';
      }
      return '<div class="mp__lineup"><div class="mp__lh">' + esc(teamAr((r.team && r.team.displayName) || '')) +
        (formation ? '<span class="mp__form">' + esc(formation) + '</span>' : '') + '</div>' +
        (starters.length ? '<ul class="mp__xi">' + starters.map(li).join('') + '</ul>' : '') +
        (subs.length ? '<details class="mp__subs"><summary>البدلاء (' + subs.length + ')</summary><ul class="mp__xi">' + subs.map(li).join('') + '</ul></details>' : '') +
      '</div>';
    }).join('') + '</div></div>';
  }

  /* أي صورة شعار تفشل تتحول دايرة فاضية بدل ما تبان مكسورة */
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'IMG' || (t.className || '').indexOf('mp__logo') === -1) return;
    var rem = t.getAttribute('data-remote') || '';
    if (rem && (t.getAttribute('src') || '').indexOf('logos/teams') > -1) {
      t.setAttribute('src', rem.charAt(0) === '/' && rem.charAt(1) === '/' ? 'https:' + rem : rem);
      t.removeAttribute('data-remote');
      return;
    }
    var ph = document.createElement('span');
    ph.className = 'mp__logo mp__logo--ph';
    ph.setAttribute('dir', 'auto');
    ph.textContent = initials(t.getAttribute('data-nm') || '');
    if (t.parentNode) t.parentNode.replaceChild(ph, t);
  }, true);


  /* ---------- صفحة ماتش من فيل جول ---------- */
  /* بلوك لكل فريق: اللاعيبة تحت بعض، وجنب اسم اللي سجّل أو خد كارت الأيقونة والدقيقة */
  function teamBlocks(rec, m) {
    rec = rec || {};
    var sq = rec.squads || {}, ev = rec.events || [];
    function norm(x) {
      return String(x || '').replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '')
        .replace(/[أإآا]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/[ةه]/g, 'ه')
        .replace(/\s+/g, ' ').trim();
    }
    var byPlayer = {};
    ev.forEach(function (e) {
      var k = norm(e.player);
      if (!k) return;
      (byPlayer[k] = byPlayer[k] || []).push(e);
    });
    function badges(k) {
      var arr = byPlayer[k] || [], out = '';
      arr.forEach(function (e) {
        var k = evKind(e);
        var ic = { goal: '⚽', own: '⚽', pengoal: '⚽', yellow: '🟨', red: '🟥' }[k];
        if (!ic) return;
        var min = (e.minute == null ? '' : e.minute) + (e.extra ? '+' + e.extra : '');
        out += '<span class="mps__b mps__b--' + (k === 'pengoal' ? 'goal' : k) + '">' + ic + (min ? ' <bdi dir="ltr">' + esc(min) + '′</bdi>' : '') + '</span>';
      });
      return out;
    }
    function row(p) {
      var k = norm(p.name);
      return '<li class="mps__p">' +
        '<span class="mps__n" dir="ltr">' + (p.num ? esc(String(p.num)) : '') + '</span>' +
        '<span class="mps__nm">' + esc(p.name) + '</span>' + badges(k) +
        '<span class="mps__pos">' + esc(p.pos || '') + '</span></li>';
    }
    function otherEvents(list) {
      var extra = list.filter(function (e) { return ['goal', 'own', 'pen', 'yellow', 'red', 'sub'].indexOf(e.kind) > -1 && !norm(e.player); });
      if (!extra.length) return '';
      return '<div class="mps__lbl">أحداث</div><ul class="mps__list">' + extra.map(function (e) {
        var min = (e.minute == null ? '' : e.minute) + (e.extra ? '+' + e.extra : '') + '′';
        return '<li class="mps__p"><span class="mps__n" dir="ltr">' + esc(min) + '</span><span class="mps__nm">' + esc(e.type || '') + '</span></li>';
      }).join('') + '</ul>';
    }
    function idOf(u) { var x = /(\d+)\.png/.exec(String(u || '')); return x ? x[1] : ''; }
    function block(name, teamId, teamName) {
      var squad = sq[teamId] || null;
      var teamEv = ev.filter(function (e) { return norm(e.team) === norm(teamName); });
      var out = '<div class="mp__sec mps"><h3>' + esc(name) + '</h3>';
      if (squad && squad.starting && squad.starting.length) {
        out += '<div class="mps__lbl">الأساسي</div><ul class="mps__list">' + squad.starting.map(row).join('') + '</ul>';
        if (squad.subs && squad.subs.length) {
          out += '<div class="mps__lbl">البدلاء</div><ul class="mps__list mps__list--sub">' + squad.subs.map(row).join('') + '</ul>';
        }
      } else {
        out += '<p class="mp__note">' + (rec.__state === 'pre' ? 'التشكيل هيتحدث أول ما يتاح من المصدر.' : 'التشكيل مش متاح من المصدر للماتش ده.') + '</p>';
        var rows = teamEv.filter(function (e) { return ['goal', 'own', 'pengoal', 'yellow', 'red', 'sub'].indexOf(evKind(e)) > -1; });
        if (rows.length) {
          out += '<div class="mps__lbl">أحداث الفريق</div><ul class="mps__list">' + rows.map(function (e) {
            var min = (e.minute == null ? '' : e.minute) + (e.extra ? '+' + e.extra : '') + '′';
            var kk = evKind(e);
            var ic = { goal: '⚽', own: '⚽', pengoal: '⚽', yellow: '🟨', red: '🟥', sub: '🔁' }[kk] || '•';
            var who = (kk === 'sub') ? (esc(e.player) + (e.player2 ? ' ← ' + esc(e.player2) : '')) : esc(e.player);
            return '<li class="mps__p"><span class="mps__n" dir="ltr">' + esc(min) + '</span><span class="mps__nm">' + ic + ' ' + who + '</span></li>';
          }).join('') + '</ul>';
        }
      }
      out += otherEvents(teamEv);
      return out + '</div>';
    }
    var hid = idOf(m.homeLogo), aid = idOf(m.awayLogo);
    var out = '';
    if (m.home) out += block(m.home, hid, m.home);
    if (m.away) out += block(m.away, aid, m.away);
    return out + '<p class="mp__note mp__note--sm">التشكيل والأحداث من فيل جول — نفس الماتش.</p>';
  }

  /* فيل جول بيسجّل ركلة الجزاء كـ goal/«ركلة جزاء» (صاحبها اللي بياخدها) — دي مش هدف.
     الهدف الفعلي من الجزاء بييجي كحدث تاني: other/«إحراز ركلة جزاء» */
  function evKind(e) {
    var ty = String((e && e.type) || '');
    if (e && e.kind === 'goal' && /ركلة\s*جزاء/.test(ty)) return 'penaward';
    if (e && e.kind === 'other' && /(إحراز|احراز)\s*ركلة\s*جزاء/.test(ty)) return 'pengoal';
    if (e && e.kind === 'other' && /ملغ/.test(ty)) return 'disallowed';
    if (e && e.kind === 'other' && /(إهدار|اهدار|مهدر)/.test(ty)) return 'penmiss';
    return (e && e.kind) || '';
  }

  function eventsHtml(ev, m) {
    var keep = ['goal', 'own', 'pengoal', 'penaward', 'penmiss', 'disallowed', 'yellow', 'red', 'sub'];
    var icon = { goal: '⚽', own: '⚽', pengoal: '⚽', penaward: '•', penmiss: '🚫', disallowed: '🚫', yellow: '🟨', red: '🟥', sub: '🔁' };
    var label = { goal: 'هدف', own: 'هدف عكسي', pengoal: 'هدف من ضربة جزاء', penaward: 'ركلة جزاء', penmiss: 'ركلة جزاء مهدرة', disallowed: 'هدف ملغي', yellow: 'بطاقة صفراء', red: 'بطاقة حمراء', sub: 'تبديل' };
    var raw = (ev || []).map(function (e) { return { e: e, k: evKind(e) }; })
      .filter(function (x) { return keep.indexOf(x.k) > -1; });
    /* لو الجزاء اتحوّل لهدف، مش بنكرر سطر «ركلة جزاء» — الهدف لوحده كفاية */
    var conv = {};
    raw.forEach(function (x) {
      if (x.k !== 'pengoal') return;
      var t = String(x.e.team || '');
      var mn = parseInt(String(x.e.minute == null ? '' : x.e.minute).replace(/[^0-9]/g, ''), 10);
      if (!isFinite(mn)) mn = 0;
      conv[t] = Math.max(conv[t] || 0, mn);
    });
    var miss = {};
    raw.forEach(function (x) {
      if (x.k !== 'penmiss') return;
      var t = String(x.e.team || '');
      var mn = parseInt(String(x.e.minute == null ? '' : x.e.minute).replace(/[^0-9]/g, ''), 10);
      if (!isFinite(mn)) mn = 0;
      miss[t] = Math.max(miss[t] || 0, mn);
    });
    var list = raw.filter(function (x) {
      if (x.k !== 'penaward') return true;
      var t = String(x.e.team || '');
      var mn = parseInt(String(x.e.minute == null ? '' : x.e.minute).replace(/[^0-9]/g, ''), 10);
      if (!isFinite(mn)) mn = 0;
      if (conv[t] && conv[t] >= mn && conv[t] - mn <= 12) return false;   /* اتحولت لهدف */
      if (miss[t] && miss[t] >= mn && miss[t] - mn <= 12) return false;   /* اتسجلت مهدرة */
      return true;
    });
    /* أي نوع تاني من المصدر (ركنية، إهدار جزاء، أي حاجة جديدة) بيظهر في «أحداث أخرى» — مفيش حدث بيختفي */
    var others = raw.filter(function (x) { return keep.indexOf(x.k) === -1; });
    function norm(x) {
      return String(x || '').replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '')
        .replace(/[أإآا]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
    }
    function row(x) {
      var e = x.e, k = x.k;
      var min = (e.minute == null ? '' : e.minute) + (e.extra ? ('+' + e.extra) : '') + '′';
      var who = (k === 'sub') ? (esc(e.player) + (e.player2 ? ' ← ' + esc(e.player2) : '')) : esc(e.player);
      var cls = (k === 'pengoal') ? 'goal' : ((k === 'penaward') ? 'pen' : ((k === 'disallowed' || k === 'penmiss') ? 'disallowed' : k));
      return '<div class="mpe mpe--' + cls + '">' +
        '<span class="mpe__min" dir="ltr">' + esc(min) + '</span>' +
        '<span class="mpe__i" aria-hidden="true">' + (icon[k] || '•') + '</span>' +
        '<span class="mpe__p">' + who + '</span>' +
        '<span class="mpe__k">' + (label[k] ? (label[k] + (/[()\-–]/.test(String(e.type || '')) ? ' ' + esc(String(e.type).replace(/^\s*هدف\s*ملغ[يو]?\s*/, '')) : '')) : esc(e.type)) + '</span>' +
        '</div>';
    }
    var home = norm(m && m.home), away = norm(m && m.away);
    var mine = [], theirs = [];
    list.forEach(function (x) {
      var e = x.e;
      var t = norm(e.team);
      if (t && home && (t === home || t.indexOf(home) > -1 || home.indexOf(t) > -1)) mine.push(x);
      else theirs.push(x);
    });
    var otherMine = [], otherTheirs = [];
    others.forEach(function (x) {
      var e = x.e;
      var t = norm(e.team);
      if (t && home && (t === home || t.indexOf(home) > -1 || home.indexOf(t) > -1)) otherMine.push(x);
      else otherTheirs.push(x);
    });
    function block(title, arr, extra) {
      if (!arr.length && !(extra && extra.length)) return '<div class="mpe__team"><div class="mps__tname">' + esc(title) + '</div><p class="mp__note">مفيش أحداث للفريق ده لحد دلوقتي.</p></div>';
      var extraHtml = (extra && extra.length)
        ? '<div class="mpe__other"><div class="mpe__olbl">أحداث أخرى</div>' + extra.map(row).join('') + '</div>'
        : '';
      return '<div class="mpe__team"><div class="mps__tname">' + esc(title) + '</div>' +
        (arr.length ? '<div class="mpe__list">' + arr.map(row).join('') + '</div>' : '') + extraHtml + '</div>';
    }
    var head2 = '<div class="mp__sec mp__sec--events"><h3>أحداث الماتش</h3>';
    if (!list.length) return head2 + '<p class="mp__note">مفيش أحداث مسجّلة للماتش ده لحد دلوقتي.</p></div>';
    return head2 + block(((m && m.home) || 'الفريق الأول'), mine, otherMine) +
      block(((m && m.away) || 'الفريق التاني'), theirs, otherTheirs) +
      '<p class="mp__note mp__note--sm">الأحداث من فيل جول — الأهداف والكروت والتبديلات بالدقيقة.</p></div>';
  }

  /* التشكيل لوحده في كارت منفصل — من غير أي أحداث */
  function squadsHtml(sq, m, state) {
    sq = sq || {};
    function idOf(u) { var x = /(\d+)\.png/.exec(String(u || '')); return x ? x[1] : ''; }
    function norm(x) {
      return String(x || '').replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
    }
    function li(p) {
      return '<li class="mps__p">' +
        '<span class="mps__n" dir="ltr">' + (p.num ? esc(String(p.num)) : '') + '</span>' +
        '<span class="mps__nm">' + esc(p.name) + '</span>' +
        '<span class="mps__pos">' + esc(p.pos || '') + '</span></li>';
    }
    function team(name, teamId) {
      var s2 = sq[teamId] || null;
      var out = '<div class="mps__team"><div class="mps__tname">' + esc(name) + '</div>';
      if (!s2 || !(s2.starting || []).length) {
        out += '<p class="mp__note">' + (state === 'pre' ? 'التشكيل هيتحدث أول ما يتاح من المصدر.' : 'التشكيل مش متاح من المصدر للماتش ده.') + '</p>';
        return out + '</div>';
      }
      out += '<div class="mps__lbl">الأساسي (' + s2.starting.length + ')</div><ul class="mps__list">' + s2.starting.map(li).join('') + '</ul>';
      if (s2.subs && s2.subs.length) {
        out += '<div class="mps__lbl">البدلاء (' + s2.subs.length + ')</div><ul class="mps__list mps__list--sub">' + s2.subs.map(li).join('') + '</ul>';
      }
      return out + '</div>';
    }
    var hid = idOf(m.homeLogo), aid = idOf(m.awayLogo);
    var has = Object.keys(sq).length;
    var body = '';
    if (m.home) body += team(m.home, hid);
    if (m.away) body += team(m.away, aid);
    return '<div class="mp__sec mps mp__sec--squads"><h3>التشكيل</h3>' + body +
      (has ? '<p class="mp__note mp__note--sm">التشكيل من فيل جول.</p>' : '') + '</div>';
  }

  function renderFg(fgId) {
    var want = String(fgId).indexOf('fg-') === 0 ? String(fgId) : ('fg-' + fgId);
    var tries = 0;
    function load() {
      tries++;
      fetch('caf.json?t=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var m = null;
          ((j && j.matches) || []).forEach(function (x) { if (x.id === want) m = x; });
          if (!m) {
            if (tries < 3) { setTimeout(load, 4000); return; }
            box.innerHTML = '<div class="mp__err">مفيش بيانات للماتش ده دلوقتي. جرّب تحديث الصفحة.' + back() + '</div>';
            return;
          }
          draw(m);
        })
        .catch(function (e) {
          box.innerHTML = '<div class="mp__err">مقدرناش نجيب تفاصيل الماتش دلوقتي. جرّب تحديث الصفحة.' + back() + '</div>';
        });
    }
    /* مصدر تاني للتشكيل: بندوّر على نفس الماتش في ESPN (بالوقت) وناخد التشكيل منها */
    function fgLineups(m, st) {
      var wrap = document.getElementById('mpFgLine');
      if (!wrap || !m || !m.date) return;
      var mt = new Date(m.date).getTime();
      if (!isFinite(mt)) return;
      var d0 = String(m.date).slice(0, 10).replace(/-/g, '');
      var days = [d0];
      function dayShift(n) {
        var x = new Date(mt + n * 86400000);
        var p = function (v) { return (v < 10 ? '0' : '') + v; };
        return '' + x.getUTCFullYear() + p(x.getUTCMonth() + 1) + p(x.getUTCDate());
      }
      days.push(dayShift(-1), dayShift(1));
      var slugs = ['caf.champions', 'caf.confed', 'all'];
      var urls = [];
      days.forEach(function (d) {
        slugs.forEach(function (sl) {
          urls.push('https://site.api.espn.com/apis/site/v2/sports/soccer/' + sl + '/scoreboard?dates=' + d);
        });
      });
      function get(u) {
        return fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
      }
      Promise.all(urls.map(get)).then(function (js) {
        var hit = null;
        js.forEach(function (j) {
          ((j && j.events) || []).forEach(function (ev) {
            if (hit) return;
            var t = new Date(ev.date).getTime();
            if (isFinite(t) && Math.abs(t - mt) < 25 * 60000) hit = ev;
          });
        });
        if (!hit) return;
        return get('https://site.api.espn.com/apis/site/v2/sports/soccer/all/summary?event=' + encodeURIComponent(hit.id))
          .then(function (d) {
            var list = ((d && d.rosters) || []).filter(function (r) { return (r.roster || []).length; });
            if (!list.length) return;
            var el = document.getElementById('mpFgLine');
            if (!el) return;
            el.innerHTML = lineupsHtml(list, st) +
              '<p class="mp__note mp__note--sm">التشكيل من إي إس بي إن — المصدر التاني للماتش.</p>';
          });
      }).catch(function () {});
    }

    function draw(m) {
      var st = m.status === 'post' ? 'post' : (m.status === 'in' ? 'in' : 'pre');
      var hs = (m.hs == null || m.hs === '') ? '' : String(m.hs);
      var as = (m.as == null || m.as === '') ? '' : String(m.as);
      var showScore = st !== 'pre' && hs !== '' && as !== '';
      /* في المباشر مانعرضش دقيقة من الملف (ممكن تكون قديمة) — بنستنى /live يملّيها */
      var mid = st === 'in'
        ? '<span class="mp__min is-live" data-min><i></i>مباشر</span>'
        : (st === 'post' ? '<span class="mp__min">انتهت</span>'
          : '<span class="mp__min">' + esc(timeAr(m.date)) + '</span>');
      var meta = [m.comp, venueAr(m.venue), m.round].filter(Boolean);

      var FB2 = followParts({ id: m.id, state: st, home: m.home, away: m.away, date: m.date, comp: m.comp, hLogo: m.homeLogo, aLogo: m.awayLogo });
      var out = '';
      out += '<div class="mp__top">' + back() + '<span class="mp__comp">' + esc(m.comp || 'ماتش كورة') + '</span></div>';
      out += '<div class="mp__board' + (st === 'in' ? ' is-live' : '') + '" data-lid="' + esc(m.id || '') + '">' +
        '<div class="mp__half mp__half--h"><div class="mp__side">' + logo({ logo: m.homeLogo }, m.home) +
          '<a class="mp__name" dir="auto" href="team.html?t=' + encodeURIComponent(m.home) + '">' + esc(aliasMp(m.home)) + '</a>' + FB2.h + '</div>' +
          (showScore ? '<b class="mp__g" dir="ltr" data-hs>' + esc(hs) + '</b>' : '') + '</div>' +
        '<div class="mp__mid">' + mid + FB2.m + '</div>' +
        '<div class="mp__half mp__half--a">' + (showScore ? '<b class="mp__g" dir="ltr" data-as>' + esc(as) + '</b>' : '') +
          '<div class="mp__side">' + logo({ logo: m.awayLogo }, m.away) +
          '<a class="mp__name" dir="auto" href="team.html?t=' + encodeURIComponent(m.away) + '">' + esc(aliasMp(m.away)) + '</a>' + FB2.a + '</div></div>' +
        '</div>';
      if (st === 'in') {
        var pinPayload = { id: m.id || '', home: m.home || '', away: m.away || '', hLogo: m.homeLogo || '', aLogo: m.awayLogo || '',
          hs: hs, as: as, kick: m.date || '', url: 'match.html?fg=' + encodeURIComponent(String(m.id || '')) };
        out += '<div class="mp__prow"><button type="button" class="mp__pin" data-pin="' + esc(JSON.stringify(pinPayload)) + '">تثبيت النتيجة</button></div>';
      }
      var metaHtml = '<div class="mp__meta">' + meta.map(esc).join(' · ') + '</div>';
      if (st === 'post') {
        out += '<div class="mp__sec"><h3>النتيجة النهائية</h3><p class="mp__note">' +
          esc(m.home) + ' ' + esc(hs) + ' — ' + esc(as) + ' ' + esc(m.away) + '</p></div>';
      } else if (st === 'pre') {
        out += '<div class="mp__sec"><h3>موعد الماتش</h3><p class="mp__note">' +
          esc(dateAr(m.date)) + ' — ' + esc(timeAr(m.date)) + ' بتوقيت القاهرة' + '</p></div>';
      }
      /* كارت الأحداث الأول (الأهم)، وبعده كارت التشكيل لوحده */
      /* زرار مشاهدة رسمي للماتش المباشر — بيفتح صفحة الناقل الرسمي بس (مفيش بث جوه الموقع) */
      if (st === 'in') {
        var wOf2 = (m.watch && m.watch.url) ? m.watch : null;
        out += '<div class="mp__sec mp__watch"><h3>شاهد الماتش</h3>' +
          (wOf2
            ? '<a class="mp__wbtn" href="' + esc(wOf2.url) + '" target="_blank" rel="noopener noreferrer">مشاهدة الماتش</a>' +
              '<p class="mp__wnote">البث على الناقل الرسمي: ' + esc(wOf2.name) + '</p>'
            : '<p class="mp__wnone">لا يوجد بث مباشر لهذا الماتش</p>') +
          '</div>';
      }
      out += '<div id="mpFgEvents"><div class="mp__sec"><h3>أحداث الماتش</h3><p class="mp__note">بنحمّل الأحداث…</p></div></div>';
      out += '<div id="mpFgSquads"><div class="mp__sec"><h3>التشكيل</h3><p class="mp__note">بنحمّل التشكيل…</p></div></div>';
      out += metaHtml;
      out += '<div class="mp__sec"><p class="mp__note">بيانات الماتش من فيل جول' +
        (st === 'in' ? ' — الدقيقة والنتيجة بيتحدّثوا مع تحديث الموقع (كل ربع ساعة في أوقات الماتشات)' : '') + '</p></div>';
      box.innerHTML = out;
      document.title = esc(m.home) + ' × ' + esc(m.away) + ' — ' + esc(m.comp || 'ماتش') + ' | عزبة زكي';
      /* الأحداث من الوركر كل ١٠ ثواني (كاش ٢٠ ث)، ولو الوركر مش متاح بنرجع لملف الموقع */
      var lastEventsJson = '';
      function paintEvents(rec) {
        var json = JSON.stringify(rec || {});
        if (json === lastEventsJson) return;      /* مفيش جديد — مفيش إعادة رسم ولا حركة للصفحة */
        lastEventsJson = json;
        var evBox = document.getElementById('mpFgEvents');
        if (evBox) evBox.innerHTML = eventsHtml((rec && rec.events) || [], m);
        var sq = document.getElementById('mpFgSquads');
        if (sq) sq.innerHTML = squadsHtml((rec && rec.squads) || {}, m, st);
      }
      function loadSquads() {
        if (window.__ezSquads && Object.keys(window.__ezSquads).length) return Promise.resolve(window.__ezSquads);
        return fetch('match-events.json?t=' + Date.now(), { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            var rec = (j || {})[m.id] || {};
            window.__ezSquads = rec.squads || {};
            return window.__ezSquads;
          })
          .catch(function () { return window.__ezSquads || {}; });
      }
      function refreshEvents() {
        return Promise.all([
          fetch('https://ezbet-push.yf41439.workers.dev/events?id=' + encodeURIComponent(m.id) + '&t=' + Date.now(), { cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
          loadSquads()
        ])
          .then(function (pair) {
            var j = pair[0], sqd = pair[1] || {};
            if (j && j.events && j.events.length) {
              paintEvents({ events: j.events, squads: sqd });
              return;
            }
            throw new Error('no events');
          })
          .catch(function () {
            return fetch('match-events.json?t=' + Date.now(), { cache: 'no-store' })
              .then(function (r) { return r.ok ? r.json() : null; })
              .then(function (j) {
                var rec = (j || {})[m.id] || {};
                window.__ezSquads = rec.squads || window.__ezSquads || {};
                paintEvents(rec);
              })
              .catch(function () {});
          });
      }
      /* الأحداث بتتحدّث مع السحب اللحظي كمان (مش بس مع البيلد كل ربع ساعة) */
      window.__ezEventsRefresh = refreshEvents;
      refreshEvents();
      /* التحديث اللحظي بقى من /live كل ١٠ ثواني — الريفريش القديم كل دقيقة بيتشال */
      if (st === 'in' && window.EZLS && window.EZLS.scheduleLive) window.EZLS.scheduleLive();
    }
    load();
  }

  function render(d, caf) {
    var c = ((d.header || {}).competitions || [])[0] || {};
    var st = c.status || {}, ty = st.type || {};
    var h = null, a = null;
    (c.competitors || []).forEach(function (x) {
      if (x.homeAway === 'home') h = x;
      if (x.homeAway === 'away') a = x;
    });
    if (!h || !a) { box.innerHTML = '<div class="mp__err">بيانات الماتش ناقصة.' + back() + '</div>'; return; }

    /* مقارنة أسماء الفرق: نفس الفريق بأسماء عربي مختلفة (فيل جول × إي إس بي إن) */
  function nmNorm(x) {
    return String(x || '').replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '')
      .replace(/[أإآا]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064A]/g, '');
  }
  function nmLetters(x) {
    var m = {}, out = [];
    nmNorm(x).split('').forEach(function (ch) { if (!m[ch]) { m[ch] = 1; out.push(ch); } });
    return out;
  }
  function sameTeam(x, y) {
    var A = nmLetters(x), B = nmLetters(y);
    if (!A.length || !B.length) return false;
    var inter = A.filter(function (ch) { return B.indexOf(ch) > -1; }).length;
    return inter / Math.min(A.length, B.length) >= 0.65;
  }

  /* أسماء عربية وشعارات محلية من فيل جول لنفس الماتش (بفرق وقت ±25 دقيقة) */
    var fg = null;
    try {
      var kt = new Date(c.date).getTime();
      var eh = teamAr(h.team && h.team.displayName), ea = teamAr(a.team && a.team.displayName);
      (caf || []).forEach(function (m) {
        if (fg) return;
        var mt = new Date(m.date).getTime();
        if (!isFinite(kt) || !isFinite(mt) || Math.abs(kt - mt) >= 25 * 60000) return;
        /* لازم نفس الفريقين — الوقت لوحده كان بيجيب ماتش تاني في نفس التوقيت */
        if (!((sameTeam(eh, m.home) && sameTeam(ea, m.away)) || (sameTeam(eh, m.away) && sameTeam(ea, m.home)))) return;
        fg = m;
      });
    } catch (e) {}
    if (fg) {
      h = Object.assign({}, h, { team: Object.assign({}, h.team, { displayName: fg.home, _logo: fg.homeLogo }) });
      a = Object.assign({}, a, { team: Object.assign({}, a.team, { displayName: fg.away, _logo: fg.awayLogo }) });
    }

    var state = ty.state || 'pre';
    var comp = compAr(c.altGameNote) || lgParam || 'ماتش كورة';
    var minute = state === 'in' ? ('د ' + (st.displayClock || ''))
      : (state === 'post' ? 'انتهت' : timeAr(c.date));
    var venue = (d.gameInfo && d.gameInfo.venue && (d.gameInfo.venue.fullName || d.gameInfo.venue.displayName)) ||
                (c.venue && (c.venue.fullName || c.venue.displayName)) || '';
    var kick = c.date ? (dateAr(c.date) + ' — ' + timeAr(c.date)) : '';
    var hs = (h.score == null || h.score === '') ? '' : h.score;
    var as = (a.score == null || a.score === '') ? '' : a.score;
    var showScore = !(state === 'pre' || hs === '' || as === '');

    var FB = followParts({ id: id, state: state, home: teamAr(h.team && h.team.displayName), away: teamAr(a.team && a.team.displayName), date: c.date, comp: comp });
    var out = '';
    out += '<div class="mp__top">' + back() + '<span class="mp__comp">' + esc(comp) + '</span></div>';
    /* هدف كل فريق جنب فريقه هو — مش رقمين في النص يتحولوا بالعكس في RTL */
    /* معرّف فيل جول بيبدأ بـ fg- عشان التحديث اللحظي يلاقي الماتش في /live */
    var liveId = (typeof fgId !== 'undefined' && fgId) ? String(fgId) : String(id || '');
    out += '<div class="mp__board' + (state === 'in' ? ' is-live' : '') + '" data-lid="' + esc(liveId) + '">' +
      '<div class="mp__half mp__half--h"><div class="mp__side">' + logo(h.team, teamAr(h.team && h.team.displayName)) +
        '<a class="mp__name" dir="auto" href="team.html?t=' + encodeURIComponent(teamAr(h.team && h.team.displayName)) + '">' + esc(teamAr(h.team && h.team.displayName)) + '</a>' +
        (h.records && h.records[0] && h.records[0].summary ? '<span class="mp__rec">' + esc(h.records[0].summary) + '</span>' : '') +
        FB.h +
      '</div>' + (showScore ? '<b class="mp__g" dir="ltr" data-hs>' + esc(hs) + '</b>' : '') + '</div>' +
      '<div class="mp__mid">' +
        '<span class="mp__min' + (state === 'in' ? ' is-live' : '') + '" data-min>' + (state === 'in' ? '<i></i>' : '') + esc(minute) + '</span>' +
        (!showScore && c.date ? '<span class="mp__time">' + esc(timeAr(c.date)) + '</span>' : '') +
        FB.m +
      '</div>' +
      '<div class="mp__half mp__half--a">' + (showScore ? '<b class="mp__g" dir="ltr">' + esc(as) + '</b>' : '') +
        '<div class="mp__side">' + logo(a.team, teamAr(a.team && a.team.displayName)) +
        '<a class="mp__name" dir="auto" href="team.html?t=' + encodeURIComponent(teamAr(a.team && a.team.displayName)) + '">' + esc(teamAr(a.team && a.team.displayName)) + '</a>' +
        (a.records && a.records[0] && a.records[0].summary ? '<span class="mp__rec">' + esc(a.records[0].summary) + '</span>' : '') +
        FB.a +
      '</div></div>' +
    '</div>';

    /* زرار أحمر «مشاهدة الآن» — للماتش المباشر بس، وبيوّدي لصفحة القناة الرسمية.
       ممنوع أي بث جوه الموقع (مفيش iframe ولا مشغل). */
    if (state === 'in') {
      var wOf = (window.EZLS && window.EZLS.watchOf) ? window.EZLS.watchOf(comp) : null;
      if (wOf) {
        out += '<a class="mp__livewatch" href="' + esc(wOf.url) + '" target="_blank" rel="noopener nofollow">' +
          '<span class="mp__livewatch__dot" aria-hidden="true"></span>مشاهدة الآن · ' + esc(wOf.name) + '</a>';
      }
    }

    var metaBits = [];
    if (venue) metaBits.push(venueAr(venue));
    /* القناة الناقلة — من بيانات الماتش لو موجودة، وإلا «لسه متحددتش» */
    /* القناة من بيانات الماتش لو موجودة — وممنوع نلمس m في المسار ده (مش معرّف) */
    var chName = '';
    try { chName = (typeof m !== 'undefined' && m && m.channel) ? String(m.channel).trim() : ''; } catch (x) {}
    if (!chName && d && d.broadcasts) {
      try {
        var br = (d.broadcasts || [])[0];
        chName = (br && (br.names || []).join('، ')) || '';
      } catch (x2) {}
    }
    metaBits.push('القناة: ' + (chName || 'لسه متحددتش'));
    if (kick) metaBits.push(kick);
    if (metaBits.length) out += '<div class="mp__meta">' + metaBits.map(esc).join(' · ') + '</div>';

    /* شاهد الماتش: مشغل يوتيوب رسمي بس لو عندنا رابط رسمي متأكدين منه،
       وإلا زرار للقناة الناقلة، وإلا بنقول الحقيقة إن البث لسه متحددش */
    var watch = (typeof m !== 'undefined' && m && m.watch) ? m.watch : {};
    if (state === 'post') {
      /* الماتش خلص: مفيش قسم «شاهد الماتش» — بلاش كنترول لايف على ماتش منتهي */
    } else if (watch.youtube) {
      out += '<div class="mp__sec mp__watch"><h3>شاهد الماتش</h3>' +
        '<div class="mp__frame"><iframe src="https://www.youtube.com/embed/' + esc(String(watch.youtube).replace(/[^\w-]/g, '')) +
        '?rel=0" title="بث الماتش" allow="accelerometer;autoplay;encrypted-media;picture-in-picture" allowfullscreen loading="lazy"></iframe></div>' +
        (watch.note ? '<p class="mp__wnote">' + esc(watch.note) + '</p>' : '') + '</div>';
    } else if (watch.channelUrl) {
      out += '<div class="mp__sec mp__watch"><h3>شاهد الماتش</h3>' +
        '<a class="mp__wbtn" href="' + esc(watch.channelUrl) + '" target="_blank" rel="noopener nofollow">مشاهدة الآن · ' +
        esc(watch.channel || 'القناة الناقلة') + '</a></div>';
    } else {
      out += '<div class="mp__sec mp__watch"><h3>شاهد الماتش</h3>' +
        '<p class="mp__wnote">البث الرسمي للماتش ده لسه متحددش. أول ما يبقى فيه بث رسمي متاح هيظهر هنا.</p></div>';
    }

    var details = (c.details || []);
    var goals = details.filter(function (x) { return x.scoringPlay; });
    var cards = details.filter(function (x) { return x.yellowCard || x.redCard; });
    if (goals.length) {
      out += '<div class="mp__sec"><h3>أهداف الماتش</h3><ul class="mp__ev">' + goals.map(function (g) {
        var who = nameAr((g.participants && g.participants[0] && g.participants[0].athlete && g.participants[0].athlete.displayName) || '');
        var team = teamAr((g.team && g.team.displayName) || '');
        var clock = (g.clock && g.clock.displayValue) || '';
        var tag = g.ownGoal ? ' (في مرماه)' : (g.penaltyKick ? ' (ضربة جزاء)' : '');
        return '<li><span class="mp__evm">د ' + esc(clock) + '</span><span class="mp__evt">' + esc(who) + esc(tag) + '</span><span class="mp__evs">' + evTeam(team) + '</span></li>';
      }).join('') + '</ul></div>';
    }
    if (cards.length) {
      out += '<div class="mp__sec"><h3>بطاقات</h3><ul class="mp__ev">' + cards.map(function (k) {
        var who = nameAr((k.participants && k.participants[0] && k.participants[0].athlete && k.participants[0].athlete.displayName) || '');
        var team = teamAr((k.team && k.team.displayName) || '');
        var clock = (k.clock && k.clock.displayValue) || '';
        var kind = k.redCard ? 'بطاقة حمراء' : 'بطاقة صفراء';
        return '<li><span class="mp__evm">د ' + esc(clock) + '</span><span class="mp__evt">' + esc(who) + ' — ' + kind + '</span><span class="mp__evs">' + evTeam(team) + '</span></li>';
      }).join('') + '</ul></div>';
    }

    out += lineupsHtml(d.rosters, state);

    out += '<div class="mp__src">البيانات من إي إس بي إن — بتتحدث لوحدها مع الصفحة.</div>';
    box.innerHTML = out;
    document.title = teamAr(h.team && h.team.displayName) + ' × ' + teamAr(a.team && a.team.displayName) + ' — عزبة زكي';
  }
})();
