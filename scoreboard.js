/* جدول الماتشات المباشر — صفحة الرياضة
   المصدر: ESPN public scoreboard API (مجاني، بدون مفتاح، CORS مفتوح).
   طلب واحد بيرجع ماتشات اليوم في كل البطولات، وبنعرض البطولات اللي عندنا اسمها بالعربي.
   التحديث تلقائي كل 45 ثانية لو فيه ماتش جاري، وكل 5 دقايق لو مفيش. */
(function () {
  'use strict';

  // أسماء البطولات بالعربي + ترتيب ظهورها
  var COMP = {
    'UEFA Champions League': ['دوري أبطال أوروبا', 1],
    'UEFA Europa League': ['الدوري الأوروبي', 2],
    'UEFA Conference League': ['دوري المؤتمر الأوروبي', 3],
    'Premier League': ['الدوري الإنجليزي', 10],
    'EFL Championship': ['دوري البطولة الإنجليزي', 11],
    'EFL League One': ['دوري الدرجة الأولى الإنجليزي', 12],
    'EFL League Two': ['دوري الدرجة الثانية الإنجليزي', 13],
    'National League': ['الدوري الوطني الإنجليزي', 14],
    'Carabao Cup': ['كأس الرابطة الإنجليزية', 15],
    'FA Cup': ['كأس الاتحاد الإنجليزي', 16],
    'LaLiga': ['الدوري الإسباني', 20],
    'Spanish LaLiga': ['الدوري الإسباني', 20],
    'Copa del Rey': ['كأس ملك إسبانيا', 21],
    'Serie A': ['الدوري الإيطالي', 30],
    'Coppa Italia': ['كأس إيطاليا', 31],
    'Bundesliga': ['الدوري الألماني', 40],
    'DFB Pokal': ['كأس ألمانيا', 41],
    'Ligue 1': ['الدوري الفرنسي', 50],
    'Coupe de France': ['كأس فرنسا', 51],
    'Eredivisie': ['الدوري الهولندي', 60],
    'Primeira Liga': ['الدوري البرتغالي', 61],
    'Süper Lig': ['الدوري التركي', 62],
    'Turkish Super Lig': ['الدوري التركي', 62],
    'Saudi Pro League': ['دوري روشن السعودي', 70],
    'Qatar Stars League': ['دوري نجوم قطر', 71],
    'UAE Pro League': ['الدوري الإماراتي', 72],
    'Egyptian Premier League': ['الدوري المصري', 5],
    'CAF Champions League': ['دوري أبطال أفريقيا', 6],
    'CAF Confederation Cup': ['كأس الكونفدرالية الأفريقية', 7],
    'AFC Champions League Elite': ['دوري أبطال آسيا', 8],
    'Moroccan Botola': ['الدوري المغربي', 73],
    'Tunisian Ligue 1': ['الدوري التونسي', 74],
    'Algerian Ligue 1': ['الدوري الجزائري', 75],
    'Scottish Premiership': ['الدوري الاسكتلندي', 80],
    'SPFL Premiership': ['الدوري الاسكتلندي', 80],
    'SPFL Championship': ['دوري الدرجة الأولى الاسكتلندي', 81],
    'Belgian Pro League': ['الدوري البلجيكي', 82],
    'Swiss Super League': ['الدوري السويسري', 83],
    'Austrian Bundesliga': ['الدوري النمساوي', 84],
    'Greek Super League': ['الدوري اليوناني', 85],
    'Danish Superliga': ['الدوري الدنماركي', 86],
    'Eliteserien': ['الدوري النرويجي', 87],
    'Allsvenskan': ['الدوري السويدي', 88],
    'Ekstraklasa': ['الدوري البولندي', 89],
    'Czech First League': ['الدوري التشيكي', 90],
    'Ukrainian Premier League': ['الدوري الأوكراني', 91],
    'Russian Premier League': ['الدوري الروسي', 92],
    'Croatian First Football League': ['الدوري الكرواتي', 93],
    'Serbian SuperLiga': ['الدوري الصربي', 94],
    'A-League Men': ['الدوري الأسترالي', 95],
    'South African Premiership': ['الدوري الجنوب أفريقي', 96],
    'Indian Football League': ['الدوري الهندي', 97],
    'Indian Super League': ['الدوري الهندي', 97],
    'Major League Soccer': ['الدوري الأمريكي', 100],
    'MLS': ['الدوري الأمريكي', 100],
    'Liga MX': ['الدوري المكسيكي', 101],
    'Brazilian Serie A': ['الدوري البرازيلي', 102],
    'Brasileirão': ['الدوري البرازيلي', 102],
    'Argentine Liga Profesional': ['الدوري الأرجنتيني', 103],
    'Copa Libertadores': ['كوبا ليبرتادوريس', 104],
    'Copa Sudamericana': ['كوبا سودأمريكانا', 105],
    'Copa Colombia': ['كأس كولومبيا', 106],
    'FIFA World Cup': ['كأس العالم', 0],
    'Club Friendly': ['ماتشات ودية', 200],
    'Club Friendlies': ['ماتشات ودية', 200]
  };

  var ROUND = [
    [/^Round of 32/i, 'دور الـ32'], [/^Round of 16/i, 'دور الـ16'],
    [/^Quarter[- ]?finals?/i, 'ربع النهائي'], [/^Semi[- ]?finals?/i, 'نصف النهائي'],
    [/^Finals?$/i, 'النهائي'], [/^1st Leg/i, 'ذهاب'], [/^2nd Leg/i, 'عودة'],
    [/^Group Stage/i, 'دور المجموعات'], [/^Regular Season/i, 'الدوري'],
    [/^Qualifying/i, 'التصفيات'], [/^Playoffs?/i, 'الملحق'],
    [/^Round (\d+)/i, function (m) { return 'الجولة ' + m[1]; }],
    [/^Round of (\d+)/i, function (m) { return 'دور الـ' + m[1]; }]
  ];

  function roundAr(txt) {
    if (!txt) return '';
    var t = txt.trim();
    for (var i = 0; i < ROUND.length; i++) {
      var m = t.match(ROUND[i][0]);
      if (m) return typeof ROUND[i][1] === 'function' ? ROUND[i][1](m) : ROUND[i][1];
    }
    return '';
  }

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
    for (var j = 0; j < TEAM_KEYS.length; j++) {
      if (low.indexOf(TEAM_KEYS[j].toLowerCase()) === 0) return TEAM_AR[TEAM_KEYS[j]];
    }
    return name;
  }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var root, tabs, liveRibbon, board, stamp, egyptBox;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }

  function cairoToday() {
    try {
      var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      return p.replace(/-/g, '');
    } catch (e) { return ymd(new Date()); }
  }

  function shiftDate(base, days) {
    var d = new Date(base.slice(0, 4) + '-' + base.slice(4, 6) + '-' + base.slice(6, 8) + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return '' + d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate());
  }

  function timeAr(iso) {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
    } catch (e) {
      var d = new Date(iso);
      return pad(d.getHours()) + ':' + pad(d.getMinutes());
    }
  }

  function compInfo(alt) {
    // altGameNote زي "Copa del Rey, Round of 32" أو "Saudi Pro League"
    if (!alt) return null;
    var parts = String(alt).split(',');
    var name = parts[0].trim();
    var round = parts.slice(1).join(',').trim();
    var hit = COMP[name];
    if (!hit) return null;
    return { ar: hit[0], order: hit[1], round: roundAr(round) || roundAr(name) || '' };
  }

  function normalize(ev) {
    var c = (ev.competitions && ev.competitions[0]) || {};
    var info = compInfo(c.altGameNote);
    if (!info) return null;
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
      league: info.ar, order: info.order,
      home: teamAr(home.team.displayName), away: teamAr(away.team.displayName),
      hs: home.score, as: away.score,
      state: ty.state, clock: st.displayClock || '',
      kickoff: c.date || ev.date,
      venue: (c.venue && (c.venue.fullName || c.venue.displayName)) || '',
      round: info.round
    };
  }

  function scoreText(m) {
    if (m.state === 'pre') return '—';
    return (m.hs == null ? 0 : m.hs) + ' - ' + (m.as == null ? 0 : m.as);
  }

  function rowHtml(m) {
    var cls = m.state === 'in' ? ' is-live' : (m.state === 'post' ? ' is-done' : '');
    var badge = m.state === 'in'
      ? '<span class="sb-live"><i></i>' + (m.clock || 'مباشر') + '</span>'
      : (m.state === 'post' ? '<span class="sb-ft">انتهت</span>' : '<span class="sb-time">' + timeAr(m.kickoff) + '</span>');
    var meta = [];
    if (m.round) meta.push(m.round);
    if (m.venue) meta.push(m.venue);
    return '<div class="sb-row' + cls + '">' +
      '<div class="sb-team sb-team--h">' + m.home + '</div>' +
      '<div class="sb-mid"><b>' + scoreText(m) + '</b>' + badge + '</div>' +
      '<div class="sb-team sb-team--a">' + m.away + '</div>' +
      '</div>' + (meta.length ? '<div class="sb-meta">' + meta.join(' · ') + '</div>' : '');
  }

  function render(matches) {
    var live = matches.filter(function (m) { return m.state === 'in'; });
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
      board.innerHTML = '<div class="sb-empty">مفيش ماتشات في اليوم ده في البطولات اللي بنتابعها. جرّب «بكرة» أو «امبارح».</div>';
      return;
    }

    var groups = {};
    matches.forEach(function (m) {
      if (!groups[m.league]) groups[m.league] = { order: m.order, list: [] };
      groups[m.league].list.push(m);
    });
    var names = Object.keys(groups).sort(function (a, b) { return groups[a].order - groups[b].order; });
    board.innerHTML = names.map(function (n) {
      var g = groups[n];
      var ordered = g.list.filter(function (m) { return m.state === 'in'; })
        .concat(g.list.filter(function (m) { return m.state === 'pre'; }))
        .concat(g.list.filter(function (m) { return m.state === 'post'; }));
      return '<div class="sb-league"><div class="sb-league__h">' + n +
        '<span>' + g.list.length + (g.list.length === 1 ? ' ماتش' : ' ماتشات') + '</span></div>' +
        ordered.map(rowHtml).join('') + '</div>';
    }).join('');
  }

  function refresh() {
    var date = root.getAttribute('data-date') || cairoToday();
    root.setAttribute('data-date', date);
    var url = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=' + date;
    fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var matches = [];
      ((j && j.events) || []).forEach(function (ev) {
        var m = normalize(ev);
        if (m) matches.push(m);
      });
      render(matches);
      var d = new Date();
      stamp.textContent = 'آخر تحديث ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) +
        ' بتوقيت القاهرة — بيتحدّث لوحده' + (matches.some(function (m) { return m.state === 'in'; }) ? ' كل 45 ثانية' : '');
      schedule(matches.some(function (m) { return m.state === 'in'; }) ? 45000 : 300000);
    }).catch(function () {
      board.innerHTML = '<div class="sb-empty">مش قادرين نحمّل الماتشات دلوقتي. جرّب تحديث الصفحة.</div>';
      schedule(120000);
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
          '</div><div class="sb-team sb-team--a">' + (f.away || '') + '</div></div>' +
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
    tabs = $('#sb-tabs'); liveRibbon = $('#sb-live'); board = $('#sb-board');
    stamp = $('#sb-stamp'); egyptBox = $('#sb-egypt');
    root.setAttribute('data-date', cairoToday());
    setTabs();
    board.innerHTML = '<div class="sb-empty">بنحمّل ماتشات النهاردة…</div>';
    refresh();
    egypt();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
