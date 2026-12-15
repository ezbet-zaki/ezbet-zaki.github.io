/* جدول الماتشات المباشر — صفحة الرياضة
   المصدر: ESPN public scoreboard API (مجاني، بدون مفتاح، CORS مفتوح).
   كل طلب بيرجع ماتشات يوم واحد لبطولة واحدة. التحديث تلقائي كل 45 ثانية لو فيه ماتش جاري. */
(function () {
  'use strict';

  var LEAGUES = [
    { slug: 'uefa.champions', ar: 'دوري أبطال أوروبا' },
    { slug: 'uefa.europa', ar: 'الدوري الأوروبي' },
    { slug: 'eng.1', ar: 'الدوري الإنجليزي' },
    { slug: 'esp.1', ar: 'الدوري الإسباني' },
    { slug: 'ita.1', ar: 'الدوري الإيطالي' },
    { slug: 'ger.1', ar: 'الدوري الألماني' },
    { slug: 'fra.1', ar: 'الدوري الفرنسي' },
    { slug: 'ned.1', ar: 'الدوري الهولندي' },
    { slug: 'por.1', ar: 'الدوري البرتغالي' },
    { slug: 'tur.1', ar: 'الدوري التركي' },
    { slug: 'ksa.1', ar: 'دوري روشن السعودي' },
    { slug: 'caf.champions', ar: 'دوري أبطال أفريقيا' },
    { slug: 'caf.confederation', ar: 'كأس الكونفدرالية الأفريقية' },
    { slug: 'eng.2', ar: 'دوري البطولة الإنجليزي' }
  ];

  var TEAM_AR = {
    // إنجلترا
    'Arsenal': 'أرسنال', 'Aston Villa': 'أستون فيلا', 'Bournemouth': 'بورنموث', 'Brentford': 'برينتفورد',
    'Brighton & Hove Albion': 'برايتون', 'Chelsea': 'تشيلسي', 'Crystal Palace': 'كريستال بالاس',
    'Everton': 'إيفرتون', 'Fulham': 'فولهام', 'Ipswich Town': 'إبسويتش', 'Leeds United': 'ليدز',
    'Leicester City': 'ليستر سيتي', 'Liverpool': 'ليفربول', 'Manchester City': 'مانشستر سيتي',
    'Manchester United': 'مانشستر يونايتد', 'Newcastle United': 'نيوكاسل', 'Nottingham Forest': 'نوتنجهام فورست',
    'Southampton': 'ساوثهامبتون', 'Tottenham Hotspur': 'توتنهام', 'West Ham United': 'وست هام',
    'Wolverhampton Wanderers': 'وولفرهامبتون', 'Hull City': 'هال سيتي', 'Sunderland': 'سندرلاند',
    'Burnley': 'بيرنلي', 'Sheffield United': 'شيفيلد يونايتد', 'West Bromwich Albion': 'وست بروميتش',
    'Norwich City': 'نوريتش', 'Watford': 'واتفورد', 'Middlesbrough': 'ميدلسبره', 'Stoke City': 'ستوك سيتي',
    'Bradford City': 'برادفورد', 'Cardiff City': 'كارديف', 'Swansea City': 'سوانزي', 'Millwall': 'ميلوول',
    'Preston North End': 'بريستون', 'Blackburn Rovers': 'بلاكبيرن', 'Coventry City': 'كوفنتري',
    'Derby County': 'ديربي', 'Portsmouth': 'بورتسموث', 'Oxford United': 'أوكسفورد', 'QPR': 'كوينز بارك رينجرز',
    // إسبانيا
    'Real Madrid': 'ريال مدريد', 'Barcelona': 'برشلونة', 'Atlético Madrid': 'أتلتيكو مدريد',
    'Athletic Club': 'أتلتيك بيلباو', 'Real Sociedad': 'ريال سوسيداد', 'Real Betis': 'ريال بيتيس',
    'Sevilla': 'إشبيلية', 'Valencia': 'فالنسيا', 'Villarreal': 'فياريال', 'Celta Vigo': 'سيلتا فيجو',
    'Espanyol': 'إسبانيول', 'Getafe': 'خيتافي', 'Osasuna': 'أوساسونا', 'Mallorca': 'مايوركا',
    'Rayo Vallecano': 'رايو فاييكانو', 'Girona': 'جيرونا', 'Alavés': 'ألافيس', 'Las Palmas': 'لاس بالماس',
    'Leganés': 'ليجانيس', 'Valladolid': 'بلد الوليد', 'Elche': 'إلتشي', 'Levante': 'ليفانتي',
    'Real Zaragoza': 'ريال سرقسطة', 'Málaga': 'ملقا', 'Real Oviedo': 'أوفييدو', 'Racing Santander': 'راسينج سانتاندير',
    'Zamora CF': 'زامورا', 'CE Europa': 'أوروبا',
    // إيطاليا
    'Juventus': 'يوفنتوس', 'Internazionale': 'إنتر ميلان', 'AC Milan': 'ميلان', 'Napoli': 'نابولي',
    'Roma': 'روما', 'Lazio': 'لاتسيو', 'Atalanta': 'أتالانتا', 'Fiorentina': 'فيورنتينا', 'Bologna': 'بولونيا',
    'Torino': 'تورينو', 'Udinese': 'أودينيزي', 'Genoa': 'جنوى', 'Cagliari': 'كالياري', 'Lecce': 'ليتشي',
    'Verona': 'هيلاس فيرونا', 'Empoli': 'إمبولي', 'Parma': 'بارما', 'Monza': 'مونزا', 'Como': 'كومو',
    'Frosinone': 'فروزينوني', 'Sassuolo': 'ساسولو', 'Pisa': 'بيزا', 'Cremonese': 'كريمونيزي', 'Bari': 'باري',
    // ألمانيا
    'Bayern Munich': 'بايرن ميونخ', 'Borussia Dortmund': 'بوروسيا دورتموند', 'Bayer Leverkusen': 'باير ليفركوزن',
    'RB Leipzig': 'لايبزيج', 'Eintracht Frankfurt': 'آينتراخت فرانكفورت', 'VfB Stuttgart': 'شتوتجارت',
    'Wolfsburg': 'فولفسبورج', 'Freiburg': 'فرايبورج', 'Hoffenheim': 'هوفنهايم', 'Werder Bremen': 'فيردر بريمن',
    'Mainz': 'ماينز', 'Augsburg': 'أوجسبورج', 'Union Berlin': 'يونيون برلين', 'Borussia Mönchengladbach': 'جلادباخ',
    'St. Pauli': 'سانت باولي', 'Heidenheim': 'هايدنهايم', 'Holstein Kiel': 'هولشتاين كيل', 'Bochum': 'بوخوم',
    // فرنسا
    'Paris Saint-Germain': 'باريس سان جيرمان', 'Marseille': 'مارسيليا', 'Monaco': 'موناكو', 'Lyon': 'ليون',
    'Lille': 'ليل', 'Nice': 'نيس', 'Lens': 'لانس', 'Rennes': 'رين', 'Stade Rennais': 'رين', 'Lorient': 'لوريان',
    'Nantes': 'نانت', 'Strasbourg': 'ستراسبورج', 'Toulouse': 'تولوز', 'Montpellier': 'مونبلييه', 'Reims': 'ريمس',
    'Brest': 'بريست', 'Auxerre': 'أوكسير', 'Le Havre': 'لوهافر', 'Angers': 'أنجيه', 'Saint-Étienne': 'سانت إتيان',
    // هولندا / البرتغال / تركيا
    'Ajax': 'أياكس', 'PSV Eindhoven': 'آيندهوفن', 'Feyenoord': 'فينورد', 'AZ Alkmaar': 'ألكمار',
    'Twente': 'تفينتي', 'Utrecht': 'أوترخت', 'Telstar': 'تيلستار', 'Willem II': 'فيليم الثاني',
    'Benfica': 'بنفيكا', 'Porto': 'بورتو', 'Sporting CP': 'سبورتنج لشبونة', 'Braga': 'براجا', 'Vitória SC': 'فيتوريا',
    'Galatasaray': 'جالطة سراي', 'Fenerbahce': 'فنربخشة', 'Besiktas': 'بشكتاش', 'Trabzonspor': 'طرابزون سبور',
    'Kasimpasa': 'قاسم باشا', 'Goztepe': 'جوزتبه', 'Amed SFK': 'أمد', 'Basaksehir': 'باشاك شهير',
    // السعودية
    'Al Hilal': 'الهلال', 'Al Nassr': 'النصر', 'Al Ittihad': 'الاتحاد', 'Al Ahli': 'الأهلي السعودي',
    'Al Shabab': 'الشباب', 'Al Ettifaq': 'الاتفاق', 'Al Taawoun': 'التعاون', 'Al Fateh': 'الفتح',
    'Al Khaleej': 'الخليج', 'Al Fayha': 'الفيحاء', 'Damac': 'ضمك', 'Al Riyadh': 'الرياض',
    'Al Qadsiah': 'القادسية', 'Al Hazem': 'الحزم', 'Al Okhdood': 'الأخدود', 'Al Raed': 'الرائد',
    'Al Wehda': 'الوحدة', 'Al Kholood': 'الخلود', 'Neom': 'نيوم',
    // مصر وأفريقيا
    'Al Ahly': 'الأهلي', 'Zamalek': 'الزمالك', 'Pyramids FC': 'بيراميدز', 'Pyramids': 'بيراميدز',
    'Ismaily': 'الإسماعيلي', 'Al Masry': 'المصري', 'ENPPI': 'إنبي', 'Smouha': 'سموحة',
    'Ceramica Cleopatra': 'سيراميكا كليوباترا', 'National Bank of Egypt': 'البنك الأهلي',
    'Zed FC': 'زد', 'Modern Sport': 'مودرن سبورت', 'Pharco': 'فاركو', 'Petrojet': 'بتروجت',
    'El Gouna': 'الجونة', 'Baladiyat El Mahalla': 'بلدية المحلة', 'Wadi Degla': 'وادي دجلة',
    'Al Ittihad Alexandria': 'الاتحاد السكندري', 'El Mokawloon': 'المقاولون العرب',
    'Tala\'ea El Gaish': 'طلائع الجيش', 'Haras El Hodoud': 'حرس الحدود', 'Ghazl El Mahalla': 'غزل المحلة',
    'Dakhleya': 'الداخلية', 'Aswan': 'أسوان', 'Olympic Club': 'الأولمبي', 'Al Hilal Omdurman': 'الهلال السوداني',
    'Esperance Sportive de Tunis': 'الترجي التونسي', 'Petro de Luanda': 'بترو أتلتيكو', 'Mamelodi Sundowns': 'صن داونز',
    'Simba SC': 'سيمبا', 'Young Africans': 'يانج أفريكانز', 'Raja Casablanca': 'الرجاء', 'Wydad Casablanca': 'الوداد',
    'AS FAR': 'الجيش الملكي', 'CR Belouizdad': 'شباب بلوزداد', 'MC Alger': 'مولودية الجزائر',
    // أوروبا أخرى
    'Shakhtar Donetsk': 'شاختار دونيتسك', 'Slovan Bratislava': 'سلوفان براتيسلافا', 'Dinamo Zagreb': 'دينامو زغرب',
    'Red Star Belgrade': 'النجم الأحمر', 'Club Brugge': 'كلوب بروج', 'Celtic': 'سيلتيك', 'Rangers': 'رينجرز',
    'Olympiacos': 'أولمبياكوس', 'Panathinaikos': 'باناثينايكوس', 'Fenerbahçe': 'فنربخشة', 'Sparta Prague': 'سبارتا براج',
    'Slavia Prague': 'سلافيا براج', 'RB Salzburg': 'سالزبورج', 'Sturm Graz': 'شتورم جراتس', 'Bologna FC': 'بولونيا',
    'Young Boys': 'يونج بويز', 'Copenhagen': 'كوبنهاجن', 'Midtjylland': 'ميتييلاند', 'Aston Villa FC': 'أستون فيلا',
    'Arsenal FC': 'أرسنال', 'Real Madrid CF': 'ريال مدريد', 'Bayern München': 'بايرن ميونخ'
  };

  var TEAM_KEYS = Object.keys(TEAM_AR).sort(function (a, b) { return b.length - a.length; });

  function teamAr(name) {
    if (!name) return '';
    if (TEAM_AR[name]) return TEAM_AR[name];
    var low = name.toLowerCase();
    for (var i = 0; i < TEAM_KEYS.length; i++) {
      if (TEAM_KEYS[i].toLowerCase() === low) return TEAM_AR[TEAM_KEYS[i]];
    }
    // مطابقة جزئية للأسامي الطويلة (زي "Bayern Munich" جوه اسم أطول)
    for (var j = 0; j < TEAM_KEYS.length; j++) {
      if (low.indexOf(TEAM_KEYS[j].toLowerCase()) === 0) return TEAM_AR[TEAM_KEYS[j]];
    }
    return name;
  }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var root, tabs, liveRibbon, board, stamp, egyptBox;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function ymd(d) {
    return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  }

  function cairoToday() {
    // تاريخ القاهرة مش تاريخ جهاز الزائر
    try {
      var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      return p.replace(/-/g, '');
    } catch (e) { return ymd(new Date()); }
  }

  function shiftDate(base, days) {
    var d = new Date(base.slice(0, 4) + '-' + base.slice(4, 6) + '-' + base.slice(6, 8) + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return ymd({ getFullYear: function () { return d.getUTCFullYear(); }, getMonth: function () { return d.getUTCMonth(); }, getDate: function () { return d.getUTCDate(); } });
  }

  function timeAr(iso) {
    try {
      return new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
    } catch (e) {
      var d = new Date(iso);
      return pad(d.getHours()) + ':' + pad(d.getMinutes());
    }
  }

  function fetchLeague(slug, date) {
    var url = 'https://site.api.espn.com/apis/site/v2/sports/soccer/' + slug + '/scoreboard?dates=' + date;
    return fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  function normalize(ev, league) {
    var c = (ev.competitions && ev.competitions[0]) || {};
    var comps = c.competitors || [];
    var home = null, away = null;
    for (var i = 0; i < comps.length; i++) {
      if (comps[i].homeAway === 'home') home = comps[i];
      if (comps[i].homeAway === 'away') away = comps[i];
    }
    if (!home || !away) return null;
    var st = c.status || {};
    var ty = st.type || {};
    return {
      league: league.ar,
      order: league.i,
      home: teamAr(home.team.displayName),
      away: teamAr(away.team.displayName),
      hs: home.score,
      as: away.score,
      state: ty.state,                 // pre / in / post
      detail: ty.shortDetail || ty.detail || '',
      clock: st.displayClock || '',
      kickoff: c.date || ev.date,
      venue: (c.venue && (c.venue.fullName || c.venue.displayName)) || '',
      round: c.altGameNote || (c.notes && c.notes[0] && c.notes[0].headline) || ''
    };
  }

  function statusText(m) {
    if (m.state === 'in') return m.clock || 'جاري';
    if (m.state === 'post') return 'انتهت';
    return timeAr(m.kickoff);
  }

  function scoreText(m) {
    if (m.state === 'pre') return '—';
    return (m.hs == null ? 0 : m.hs) + ' - ' + (m.as == null ? 0 : m.as);
  }

  function rowHtml(m) {
    var live = m.state === 'in' ? ' is-live' : (m.state === 'post' ? ' is-done' : '');
    var badge = m.state === 'in' ? '<span class="sb-live"><i></i>' + (m.clock || 'مباشر') + '</span>'
      : (m.state === 'post' ? '<span class="sb-ft">انتهت</span>' : '<span class="sb-time">' + statusText(m) + '</span>');
    var meta = [];
    if (m.round) meta.push(m.round);
    if (m.venue) meta.push(m.venue);
    return '<div class="sb-row' + live + '">' +
      '<div class="sb-team sb-team--h">' + m.home + '</div>' +
      '<div class="sb-mid"><b>' + scoreText(m) + '</b>' + badge + '</div>' +
      '<div class="sb-team sb-team--a">' + m.away + '</div>' +
      '</div>' +
      (meta.length ? '<div class="sb-meta">' + meta.join(' · ') + '</div>' : '');
  }

  function render(matches) {
    var live = matches.filter(function (m) { return m.state === 'in'; });
    var pre = matches.filter(function (m) { return m.state === 'pre'; });
    var post = matches.filter(function (m) { return m.state === 'post'; });

    // شريط المباشر
    if (live.length) {
      liveRibbon.hidden = false;
      liveRibbon.innerHTML = '<span class="sbr__t">مباشر الآن</span>' + live.map(function (m) {
        return '<span class="sbr__m"><i></i>' + m.home + ' ' + scoreText(m) + ' ' + m.away +
          ' <em>' + (m.clock || '') + '</em></span>';
      }).join('');
    } else {
      liveRibbon.hidden = true;
      liveRibbon.innerHTML = '';
    }

    if (!matches.length) {
      board.innerHTML = '<div class="sb-empty">مفيش ماتشات في اليوم ده في البطولات اللي بنتابعها.</div>';
      return;
    }

    var byLeague = {};
    matches.forEach(function (m) {
      if (!byLeague[m.league]) byLeague[m.league] = { order: m.order, list: [] };
      byLeague[m.league].list.push(m);
    });

    var names = Object.keys(byLeague).sort(function (a, b) { return byLeague[a].order - byLeague[b].order; });
    var html = '';
    names.forEach(function (n) {
      var g = byLeague[n];
      var ordered = g.list.filter(function (m) { return m.state === 'in'; })
        .concat(g.list.filter(function (m) { return m.state === 'pre'; }))
        .concat(g.list.filter(function (m) { return m.state === 'post'; }));
      html += '<div class="sb-league"><div class="sb-league__h">' + n +
        '<span>' + g.list.length + (g.list.length === 1 ? ' ماتش' : ' ماتشات') + '</span></div>' +
        ordered.map(rowHtml).join('') + '</div>';
    });
    board.innerHTML = html;
  }

  function refresh() {
    var date = root.getAttribute('data-date') || cairoToday();
    root.setAttribute('data-date', date);
    var jobs = LEAGUES.map(function (l, i) { return fetchLeague(l.slug, date).then(function (j) { return { l: l, j: j, i: i }; }); });
    Promise.all(jobs).then(function (res) {
      var matches = [];
      res.forEach(function (r) {
        if (!r.j) return;
        (r.j.events || []).forEach(function (ev) {
          var m = normalize(ev, { ar: r.l.ar, i: r.i });
          if (m) matches.push(m);
        });
      });
      render(matches);
      var d = new Date();
      stamp.textContent = 'آخر تحديث ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' — بيتحدث لوحده';
      schedule(matches.some(function (m) { return m.state === 'in'; }) ? 45000 : 300000);
    });
  }

  var timer = null;
  function schedule(ms) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      if (document.hidden) { schedule(ms); return; }
      refresh();
    }, ms);
  }

  function setTabs() {
    var today = cairoToday();
    var items = [
      { k: shiftDate(today, -1), t: 'امبارح' },
      { k: today, t: 'النهاردة' },
      { k: shiftDate(today, 1), t: 'بكرة' }
    ];
    var cur = root.getAttribute('data-date') || today;
    tabs.innerHTML = items.map(function (x) {
      return '<button type="button" class="sb-tab' + (x.k === cur ? ' is-on' : '') + '" data-d="' + x.k + '">' + x.t + '</button>';
    }).join('');
    Array.prototype.forEach.call(tabs.querySelectorAll('.sb-tab'), function (b) {
      b.addEventListener('click', function () {
        root.setAttribute('data-date', b.getAttribute('data-d'));
        setTabs();
        board.innerHTML = '<div class="sb-empty">بنحمّل الماتشات…</div>';
        refresh();
      });
    });
  }

  function egypt() {
    if (!egyptBox) return;
    fetch('egypt.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.fixtures || !d.fixtures.length) {
        egyptBox.innerHTML = '<div class="sb-empty">مفيش ماتشات مصرية مسجلة دلوقتي.</div>';
        return;
      }
      var rows = d.fixtures.map(function (f) {
        var live = (f.status || '') === 'live';
        var done = (f.status || '') === 'done';
        var mid = done || live ? (f.score || '—') : (f.time || '—');
        return '<div class="sb-row' + (live ? ' is-live' : (done ? ' is-done' : '')) + '">' +
          '<div class="sb-team sb-team--h">' + (f.home || '') + '</div>' +
          '<div class="sb-mid"><b>' + mid + '</b>' +
          (live ? '<span class="sb-live"><i></i>مباشر</span>' : (done ? '<span class="sb-ft">انتهت</span>' : '')) +
          '</div>' +
          '<div class="sb-team sb-team--a">' + (f.away || '') + '</div></div>' +
          ((f.round || f.venue) ? '<div class="sb-meta">' + [f.round, f.venue].filter(Boolean).join(' · ') + '</div>' : '');
      }).join('');
      var st = '';
      if (d.standings && d.standings.length) {
        st = '<table class="sb-table"><thead><tr><th>#</th><th>الفريق</th><th>لعب</th><th>نقاط</th></tr></thead><tbody>' +
          d.standings.map(function (s, i) {
            return '<tr><td>' + (i + 1) + '</td><td>' + s.team + '</td><td>' + (s.played || '-') + '</td><td><b>' + (s.points || '-') + '</b></td></tr>';
          }).join('') + '</tbody></table>';
      }
      egyptBox.innerHTML = '<div class="sb-league">' + rows + '</div>' + st +
        '<div class="sb-note">' + (d.note || '') + (d.updated ? ' — آخر تحديث: ' + d.updated : '') + '</div>';
    }).catch(function () {
      egyptBox.innerHTML = '<div class="sb-empty">مش قادرين نحمّل بيانات الدوري المصري دلوقتي.</div>';
    });
  }

  function boot() {
    root = $('#scoreboard');
    if (!root) return;
    tabs = $('#sb-tabs');
    liveRibbon = $('#sb-live');
    board = $('#sb-board');
    stamp = $('#sb-stamp');
    egyptBox = $('#sb-egypt');
    root.setAttribute('data-date', cairoToday());
    setTabs();
    board.innerHTML = '<div class="sb-empty">بنحمّل ماتشات النهاردة…</div>';
    refresh();
    egypt();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
