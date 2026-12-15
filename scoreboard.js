/* مركز الرياضة: تاب للألعاب + ماتشات وترتيب مباشر
   المصادر: ESPN public API (بدون مفتاح، CORS مفتوح) + egypt.json للدوري المصري.
   مفيش أي رقم مكتوب بإيدنا: كل حاجة بتيجي من الـAPI أو من ملفات الموقع. */
(function () {
  'use strict';

  var COMP = {
    'UEFA Champions League': ['دوري أبطال أوروبا', 1], 'UEFA Europa League': ['الدوري الأوروبي', 2],
    'UEFA Conference League': ['دوري المؤتمر الأوروبي', 3], 'Premier League': ['الدوري الإنجليزي', 10],
    'EFL Championship': ['دوري البطولة الإنجليزي', 11], 'EFL League One': ['دوري الدرجة الأولى الإنجليزي', 12],
    'EFL League Two': ['دوري الدرجة الثانية الإنجليزي', 13], 'National League': ['الدوري الوطني الإنجليزي', 14],
    'Carabao Cup': ['كأس الرابطة الإنجليزية', 15], 'FA Cup': ['كأس الاتحاد الإنجليزي', 16],
    'LaLiga': ['الدوري الإسباني', 20], 'Spanish LaLiga': ['الدوري الإسباني', 20],
    'Copa del Rey': ['كأس ملك إسبانيا', 21], 'Serie A': ['الدوري الإيطالي', 30],
    'Coppa Italia': ['كأس إيطاليا', 31], 'Bundesliga': ['الدوري الألماني', 40],
    'DFB Pokal': ['كأس ألمانيا', 41], 'Ligue 1': ['الدوري الفرنسي', 50], 'Coupe de France': ['كأس فرنسا', 51],
    'Eredivisie': ['الدوري الهولندي', 60], 'Primeira Liga': ['الدوري البرتغالي', 61],
    'Süper Lig': ['الدوري التركي', 62], 'Turkish Super Lig': ['الدوري التركي', 62],
    'Saudi Pro League': ['دوري روشن السعودي', 70], 'Qatar Stars League': ['دوري نجوم قطر', 71],
    'UAE Pro League': ['الدوري الإماراتي', 72], 'CAF Champions League': ['دوري أبطال أفريقيا', 6],
    'CAF Confederation Cup': ['كأس الكونفدرالية الأفريقية', 7], 'AFC Champions League Elite': ['دوري أبطال آسيا', 8],
    'Moroccan Botola': ['الدوري المغربي', 73], 'Tunisian Ligue 1': ['الدوري التونسي', 74],
    'Algerian Ligue 1': ['الدوري الجزائري', 75], 'Scottish Premiership': ['الدوري الاسكتلندي', 80],
    'SPFL Premiership': ['الدوري الاسكتلندي', 80], 'SPFL Championship': ['دوري الدرجة الأولى الاسكتلندي', 81],
    'Belgian Pro League': ['الدوري البلجيكي', 82], 'Swiss Super League': ['الدوري السويسري', 83],
    'Austrian Bundesliga': ['الدوري النمساوي', 84], 'Greek Super League': ['الدوري اليوناني', 85],
    'Danish Superliga': ['الدوري الدنماركي', 86], 'Eliteserien': ['الدوري النرويجي', 87],
    'Allsvenskan': ['الدوري السويدي', 88], 'Ekstraklasa': ['الدوري البولندي', 89],
    'Czech First League': ['الدوري التشيكي', 90], 'Ukrainian Premier League': ['الدوري الأوكراني', 91],
    'Russian Premier League': ['الدوري الروسي', 92], 'Croatian First Football League': ['الدوري الكرواتي', 93],
    'Serbian SuperLiga': ['الدوري الصربي', 94], 'A-League Men': ['الدوري الأسترالي', 95],
    'South African Premiership': ['الدوري الجنوب أفريقي', 96], 'Indian Football League': ['الدوري الهندي', 97],
    'Indian Super League': ['الدوري الهندي', 97], 'Major League Soccer': ['الدوري الأمريكي', 100],
    'MLS': ['الدوري الأمريكي', 100], 'Liga MX': ['الدوري المكسيكي', 101],
    'Brazilian Serie A': ['الدوري البرازيلي', 102], 'Brasileirão': ['الدوري البرازيلي', 102],
    'Argentine Liga Profesional': ['الدوري الأرجنتيني', 103], 'Copa Libertadores': ['كوبا ليبرتادوريس', 104],
    'Copa Sudamericana': ['كوبا سودأمريكانا', 105], 'Copa Colombia': ['كأس كولومبيا', 106],
    'FIFA World Cup': ['كأس العالم', 0], 'Club Friendly': ['ماتشات ودية', 200], 'Club Friendlies': ['ماتشات ودية', 200]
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
    var t = String(txt).trim();
    for (var i = 0; i < ROUND.length; i++) {
      var m = t.match(ROUND[i][0]);
      if (m) return typeof ROUND[i][1] === 'function' ? ROUND[i][1](m) : ROUND[i][1];
    }
    return '';
  }

  var TEAM_AR = {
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
    'Real Madrid': 'ريال مدريد', 'Barcelona': 'برشلونة', 'Atlético Madrid': 'أتلتيكو مدريد',
    'Athletic Club': 'أتلتيك بيلباو', 'Real Sociedad': 'ريال سوسيداد', 'Real Betis': 'ريال بيتيس',
    'Sevilla': 'إشبيلية', 'Valencia': 'فالنسيا', 'Villarreal': 'فياريال', 'Celta Vigo': 'سيلتا فيجو',
    'Espanyol': 'إسبانيول', 'Getafe': 'خيتافي', 'Osasuna': 'أوساسونا', 'Mallorca': 'مايوركا',
    'Rayo Vallecano': 'رايو فاييكانو', 'Girona': 'جيرونا', 'Alavés': 'ألافيس', 'Las Palmas': 'لاس بالماس',
    'Leganés': 'ليجانيس', 'Valladolid': 'بلد الوليد', 'Elche': 'إلتشي', 'Levante': 'ليفانتي',
    'Real Zaragoza': 'ريال سرقسطة', 'Málaga': 'ملقا', 'Real Oviedo': 'أوفييدو',
    'Juventus': 'يوفنتوس', 'Internazionale': 'إنتر ميلان', 'AC Milan': 'ميلان', 'Napoli': 'نابولي',
    'Roma': 'روما', 'Lazio': 'لاتسيو', 'Atalanta': 'أتالانتا', 'Fiorentina': 'فيورنتينا', 'Bologna': 'بولونيا',
    'Torino': 'تورينو', 'Udinese': 'أودينيزي', 'Genoa': 'جنوى', 'Cagliari': 'كالياري', 'Lecce': 'ليتشي',
    'Verona': 'هيلاس فيرونا', 'Empoli': 'إمبولي', 'Parma': 'بارما', 'Monza': 'مونزا', 'Como': 'كومو',
    'Frosinone': 'فروزينوني', 'Sassuolo': 'ساسولو', 'Pisa': 'بيزا', 'Cremonese': 'كريمونيزي', 'Bari': 'باري',
    'Bayern Munich': 'بايرن ميونخ', 'Borussia Dortmund': 'بوروسيا دورتموند', 'Bayer Leverkusen': 'باير ليفركوزن',
    'RB Leipzig': 'لايبزيج', 'Eintracht Frankfurt': 'آينتراخت فرانكفورت', 'VfB Stuttgart': 'شتوتجارت',
    'Wolfsburg': 'فولفسبورج', 'Freiburg': 'فرايبورج', 'Hoffenheim': 'هوفنهايم', 'Werder Bremen': 'فيردر بريمن',
    'Mainz': 'ماينز', 'Augsburg': 'أوجسبورج', 'Union Berlin': 'يونيون برلين', 'Borussia Mönchengladbach': 'جلادباخ',
    'St. Pauli': 'سانت باولي', 'Heidenheim': 'هايدنهايم', 'Holstein Kiel': 'هولشتاين كيل', 'Bochum': 'بوخوم',
    'Paris Saint-Germain': 'باريس سان جيرمان', 'Marseille': 'مارسيليا', 'Monaco': 'موناكو', 'Lyon': 'ليون',
    'Lille': 'ليل', 'Nice': 'نيس', 'Lens': 'لانس', 'Rennes': 'رين', 'Stade Rennais': 'رين', 'Lorient': 'لوريان',
    'Nantes': 'نانت', 'Strasbourg': 'ستراسبورج', 'Toulouse': 'تولوز', 'Montpellier': 'مونبلييه', 'Reims': 'ريمس',
    'Brest': 'بريست', 'Auxerre': 'أوكسير', 'Le Havre': 'لوهافر', 'Angers': 'أنجيه', 'Saint-Étienne': 'سانت إتيان',
    'Ajax': 'أياكس', 'PSV Eindhoven': 'آيندهوفن', 'Feyenoord': 'فينورد', 'AZ Alkmaar': 'ألكمار',
    'Twente': 'تفينتي', 'Utrecht': 'أوترخت', 'Telstar': 'تيلستار', 'Willem II': 'فيليم الثاني',
    'Benfica': 'بنفيكا', 'Porto': 'بورتو', 'Sporting CP': 'سبورتنج لشبونة', 'Braga': 'براجا',
    'Galatasaray': 'جالطة سراي', 'Fenerbahce': 'فنربخشة', 'Fenerbahçe': 'فنربخشة', 'Besiktas': 'بشكتاش',
    'Trabzonspor': 'طرابزون سبور', 'Kasimpasa': 'قاسم باشا', 'Goztepe': 'جوزتبه', 'Basaksehir': 'باشاك شهير',
    'Al Hilal': 'الهلال', 'Al Nassr': 'النصر', 'Al Ittihad': 'الاتحاد', 'Al Ahli': 'الأهلي السعودي',
    'Al Shabab': 'الشباب', 'Al Ettifaq': 'الاتفاق', 'Al Taawoun': 'التعاون', 'Al Fateh': 'الفتح',
    'Al Khaleej': 'الخليج', 'Al Fayha': 'الفيحاء', 'Damac': 'ضمك', 'Al Riyadh': 'الرياض',
    'Al Qadsiah': 'القادسية', 'Al Hazem': 'الحزم', 'Al Okhdood': 'الأخدود', 'Al Raed': 'الرائد',
    'Al Wehda': 'الوحدة', 'Al Kholood': 'الخلود', 'Neom': 'نيوم',
    'Al Ahly': 'الأهلي', 'Zamalek': 'الزمالك', 'Pyramids FC': 'بيراميدز', 'Pyramids': 'بيراميدز',
    'Ismaily': 'الإسماعيلي', 'Al Masry': 'المصري', 'ENPPI': 'إنبي', 'Smouha': 'سموحة',
    'Ceramica Cleopatra': 'سيراميكا كليوباترا', 'National Bank of Egypt': 'البنك الأهلي',
    'Zed FC': 'زد', 'Modern Sport': 'مودرن سبورت', 'Pharco': 'فاركو', 'Petrojet': 'بتروجت',
    'El Gouna': 'الجونة', 'Baladiyat El Mahalla': 'بلدية المحلة', 'Wadi Degla': 'وادي دجلة',
    'Al Ittihad Alexandria': 'الاتحاد السكندري', 'El Mokawloon': 'المقاولون العرب',
    "Tala'ea El Gaish": 'طلائع الجيش', 'Haras El Hodoud': 'حرس الحدود', 'Ghazl El Mahalla': 'غزل المحلة',
    'Dakhleya': 'الداخلية', 'Aswan': 'أسوان', 'Olympic Club': 'الأولمبي', 'Al Hilal Omdurman': 'الهلال السوداني',
    'Esperance Sportive de Tunis': 'الترجي التونسي', 'Petro de Luanda': 'بترو أتلتيكو',
    'Mamelodi Sundowns': 'صن داونز', 'Simba SC': 'سيمبا', 'Young Africans': 'يانج أفريكانز',
    'Raja Casablanca': 'الرجاء', 'Wydad Casablanca': 'الوداد', 'AS FAR': 'الجيش الملكي',
    'CR Belouizdad': 'شباب بلوزداد', 'MC Alger': 'مولودية الجزائر',
    'Shakhtar Donetsk': 'شاختار دونيتسك', 'Slovan Bratislava': 'سلوفان براتيسلافا', 'Dinamo Zagreb': 'دينامو زغرب',
    'Red Star Belgrade': 'النجم الأحمر', 'Club Brugge': 'كلوب بروج', 'Celtic': 'سيلتيك', 'Rangers': 'رينجرز',
    'Olympiacos': 'أولمبياكوس', 'Panathinaikos': 'باناثينايكوس', 'Sparta Prague': 'سبارتا براج',
    'Slavia Prague': 'سلافيا براج', 'RB Salzburg': 'سالزبورج', 'Sturm Graz': 'شتورم جراتس',
    'Young Boys': 'يونج بويز', 'Copenhagen': 'كوبنهاجن', 'Midtjylland': 'ميتييلاند',
    'Bologna FC': 'بولونيا', 'Bayern München': 'بايرن ميونخ', 'Real Madrid CF': 'ريال مدريد',
    'Arsenal FC': 'أرسنال', 'Aston Villa FC': 'أستون فيلا'
  };
  var TEAM_KEYS = Object.keys(TEAM_AR).sort(function (a, b) { return b.length - a.length; });

  function teamAr(name) {
    if (!name) return '';
    if (TEAM_AR[name]) return TEAM_AR[name];
    var low = name.toLowerCase();
    for (var i = 0; i < TEAM_KEYS.length; i++) if (TEAM_KEYS[i].toLowerCase() === low) return TEAM_AR[TEAM_KEYS[i]];
    for (var j = 0; j < TEAM_KEYS.length; j++) if (low.indexOf(TEAM_KEYS[j].toLowerCase()) === 0) return TEAM_AR[TEAM_KEYS[j]];
    return name;
  }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function cairoToday() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' })
        .format(new Date()).replace(/-/g, '');
    } catch (e) { var d = new Date(); return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  }
  function shiftDate(base, days) {
    var d = new Date(base.slice(0, 4) + '-' + base.slice(4, 6) + '-' + base.slice(6, 8) + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return '' + d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate());
  }
  function timeAr(iso) {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
    } catch (e) { var d = new Date(iso); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  }
  function get(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  /* ---------------- كرة القدم: ماتشات ---------------- */
  var fb = { date: null, timer: null };

  function compInfo(alt) {
    if (!alt) return null;
    var parts = String(alt).split(',');
    var hit = COMP[parts[0].trim()];
    if (!hit) return null;
    return { ar: hit[0], order: hit[1], round: roundAr(parts.slice(1).join(',').trim()) };
  }

  function fbMatch(ev) {
    var c = (ev.competitions && ev.competitions[0]) || {};
    var info = compInfo(c.altGameNote);
    if (!info) return null;
    var comps = c.competitors || [], home = null, away = null;
    comps.forEach(function (x) { if (x.homeAway === 'home') home = x; if (x.homeAway === 'away') away = x; });
    if (!home || !away) return null;
    var st = c.status || {}, ty = st.type || {};
    return { league: info.ar, order: info.order, home: teamAr(home.team.displayName), away: teamAr(away.team.displayName),
      hs: home.score, as: away.score, state: ty.state, clock: st.displayClock || '', kickoff: c.date || ev.date,
      venue: (c.venue && (c.venue.fullName || c.venue.displayName)) || '', round: info.round };
  }

  function scoreText(m) { return m.state === 'pre' ? '—' : (m.hs == null ? 0 : m.hs) + ' - ' + (m.as == null ? 0 : m.as); }

  function matchRow(m) {
    var cls = m.state === 'in' ? ' is-live' : (m.state === 'post' ? ' is-done' : '');
    var badge = m.state === 'in' ? '<span class="sb-live"><i></i>' + (m.clock || 'مباشر') + '</span>'
      : (m.state === 'post' ? '<span class="sb-ft">انتهت</span>' : '<span class="sb-time">' + timeAr(m.kickoff) + '</span>');
    var meta = [m.round, m.venue].filter(Boolean).join(' · ');
    return '<div class="sb-row' + cls + '">' +
      '<div class="sb-team sb-team--h">' + m.home + '</div>' +
      '<div class="sb-mid"><b>' + scoreText(m) + '</b>' + badge + '</div>' +
      '<div class="sb-team sb-team--a">' + m.away + '</div></div>' +
      (meta ? '<div class="sb-meta">' + meta + '</div>' : '');
  }

  function renderFb(matches) {
    var live = matches.filter(function (m) { return m.state === 'in'; });
    var ribbon = $('#sb-live');
    if (live.length) {
      ribbon.hidden = false;
      ribbon.innerHTML = '<span class="sbr__t">مباشر الآن</span>' + live.map(function (m) {
        return '<span class="sbr__m"><i></i>' + m.home + ' ' + scoreText(m) + ' ' + m.away + ' <em>' + (m.clock || '') + '</em></span>';
      }).join('');
    } else { ribbon.hidden = true; ribbon.innerHTML = ''; }

    var board = $('#sb-board');
    if (!matches.length) { board.innerHTML = '<div class="sb-empty">مفيش ماتشات في اليوم ده في البطولات اللي بنتابعها. جرّب «بكرة» أو «امبارح».</div>'; return; }
    var groups = {};
    matches.forEach(function (m) { (groups[m.league] = groups[m.league] || { order: m.order, list: [] }).list.push(m); });
    board.innerHTML = Object.keys(groups).sort(function (a, b) { return groups[a].order - groups[b].order; }).map(function (n) {
      var g = groups[n];
      var ordered = g.list.filter(function (m) { return m.state === 'in'; })
        .concat(g.list.filter(function (m) { return m.state === 'pre'; }))
        .concat(g.list.filter(function (m) { return m.state === 'post'; }));
      return '<div class="sb-league"><div class="sb-league__h">' + n + '<span>' + g.list.length +
        (g.list.length === 1 ? ' ماتش' : ' ماتشات') + '</span></div>' + ordered.map(matchRow).join('') + '</div>';
    }).join('');
  }

  function fbRefresh() {
    var date = fb.date || cairoToday();
    fb.date = date;
    get('https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=' + date).then(function (j) {
      var matches = [];
      ((j && j.events) || []).forEach(function (ev) { var m = fbMatch(ev); if (m) matches.push(m); });
      renderFb(matches);
      var d = new Date();
      $('#sb-stamp').textContent = 'آخر تحديث ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) +
        ' بتوقيت القاهرة — بيتحدّث لوحده' + (matches.some(function (m) { return m.state === 'in'; }) ? ' كل 45 ثانية' : '');
      if (fb.timer) clearTimeout(fb.timer);
      fb.timer = setTimeout(function () { if (!document.hidden) fbRefresh(); }, matches.some(function (m) { return m.state === 'in'; }) ? 45000 : 300000);
    });
  }

  function fbTabs() {
    var today = cairoToday(), cur = fb.date || today;
    var items = [{ k: shiftDate(today, -1), t: 'امبارح' }, { k: today, t: 'النهاردة' }, { k: shiftDate(today, 1), t: 'بكرة' }];
    var box = $('#sb-tabs');
    box.innerHTML = items.map(function (x) {
      return '<button type="button" class="sb-tab' + (x.k === cur ? ' is-on' : '') + '" data-d="' + x.k + '">' + x.t + '</button>';
    }).join('');
    $$('.sb-tab', box).forEach(function (b) {
      b.addEventListener('click', function () {
        fb.date = b.getAttribute('data-d'); fbTabs();
        $('#sb-board').innerHTML = '<div class="sb-empty">بنحمّل الماتشات…</div>';
        fbRefresh();
      });
    });
  }

  /* ---------------- كرة القدم: الترتيب ---------------- */
  var LEAGUES = [
    { id: 'egy', ar: 'الدوري المصري' },
    { id: 'uefa.champions', ar: 'دوري أبطال أوروبا' },
    { id: 'eng.1', ar: 'الدوري الإنجليزي' },
    { id: 'esp.1', ar: 'الدوري الإسباني' },
    { id: 'ita.1', ar: 'الدوري الإيطالي' },
    { id: 'ger.1', ar: 'الدوري الألماني' },
    { id: 'fra.1', ar: 'الدوري الفرنسي' }
  ];
  var stCache = {};
  var stCurrent = 'egy';

  function tableHtml(rows) {
    if (!rows || !rows.length) return '<div class="sb-empty">مفيش بيانات ترتيب متاحة دلوقتي.</div>';
    var body = rows.map(function (r) {
      var gd = (r.gf == null || r.ga == null) ? '' : (r.gf - r.ga > 0 ? '+' : '') + (r.gf - r.ga);
      return '<tr><td class="st-rank">' + r.rank + '</td><td class="st-team">' + r.team + '</td>' +
        '<td>' + r.played + '</td><td class="st-hide">' + r.won + '</td><td class="st-hide">' + r.drawn + '</td>' +
        '<td class="st-hide">' + r.lost + '</td><td class="st-hide">' + r.gf + '</td><td class="st-hide">' + r.ga + '</td>' +
        '<td>' + gd + '</td><td class="st-pts">' + r.points + '</td></tr>';
    }).join('');
    return '<div class="st-wrap"><table class="st"><thead><tr><th>#</th><th class="st-team">الفريق</th><th>لعب</th>' +
      '<th class="st-hide">فوز</th><th class="st-hide">تعادل</th><th class="st-hide">خسارة</th>' +
      '<th class="st-hide">له</th><th class="st-hide">عليه</th><th>+/-</th><th>نقاط</th></tr></thead><tbody>' +
      body + '</tbody></table></div>';
  }

  function espnStandings(slug) {
    return get('https://site.api.espn.com/apis/v2/sports/soccer/' + slug + '/standings').then(function (d) {
      if (!d) return [];
      var ch = (d.children && d.children[0]) || null;
      var st = (ch && ch.standings) || d.standings || {};
      var entries = st.entries || [];
      var rows = entries.map(function (e, i) {
        var s = {};
        (e.stats || []).forEach(function (x) { s[x.name] = x.value; });
        return {
          rank: (s.rank != null ? s.rank : i + 1), team: teamAr(e.team.displayName || e.team.name),
          played: s.gamesPlayed, won: s.wins, drawn: s.ties, lost: s.losses,
          gf: s.pointsFor, ga: s.pointsAgainst, points: s.points
        };
      });
      rows.sort(function (a, b) { return a.rank - b.rank; });
      return rows;
    });
  }

  function showTable(id) {
    stCurrent = id;
    $$('#fb-leagues .hub__chip').forEach(function (c) { c.classList.toggle('is-on', c.getAttribute('data-id') === id); });
    var box = $('#fb-standings');
    box.innerHTML = '<div class="sb-empty">بنحمّل الترتيب…</div>';
    if (id === 'egy') {
      get('egypt.json').then(function (d) {
        var rows = ((d && d.standings) || []).map(function (r) { return r; });
        box.innerHTML = tableHtml(rows) + '<div class="sb-note">' + ((d && d.standings_source) || 'الدوري المصري') +
          (d && d.updated ? ' — آخر تحديث: ' + d.updated : '') + '</div>';
      });
      return;
    }
    if (stCache[id]) { box.innerHTML = tableHtml(stCache[id]) + '<div class="sb-note">المصدر: ESPN — بيتحدّث تلقائيًا</div>'; return; }
    espnStandings(id).then(function (rows) {
      stCache[id] = rows;
      box.innerHTML = tableHtml(rows) + '<div class="sb-note">المصدر: ESPN — بيتحدّث تلقائيًا</div>';
    });
  }

  function fbLeagues() {
    $('#fb-leagues').innerHTML = LEAGUES.map(function (l) {
      return '<button type="button" class="hub__chip' + (l.id === stCurrent ? ' is-on' : '') + '" data-id="' + l.id + '">' + l.ar + '</button>';
    }).join('');
    $$('#fb-leagues .hub__chip').forEach(function (b) {
      b.addEventListener('click', function () { showTable(b.getAttribute('data-id')); });
    });
  }

  /* ---------------- كرة السلة (NBA) ---------------- */
  var bk = { date: null };

  function nbaMatches() {
    var date = bk.date || cairoToday();
    get('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=' + date).then(function (j) {
      var box = $('#bk-board');
      var evs = (j && j.events) || [];
      if (!evs.length) { box.innerHTML = '<div class="sb-empty">مفيش ماتشات NBA في اليوم ده.</div>'; return; }
      box.innerHTML = evs.map(function (ev) {
        var c = ev.competitions[0], st = c.status || {}, ty = st.type || {};
        var h = null, a = null;
        (c.competitors || []).forEach(function (x) { if (x.homeAway === 'home') h = x; if (x.homeAway === 'away') a = x; });
        if (!h || !a) return '';
        var live = ty.state === 'in', post = ty.state === 'post';
        var score = ty.state === 'pre' ? '—' : h.score + ' - ' + a.score;
        return '<div class="sb-row' + (live ? ' is-live' : (post ? ' is-done' : '')) + '">' +
          '<div class="sb-team sb-team--h">' + h.team.displayName + '</div>' +
          '<div class="sb-mid"><b>' + score + '</b>' +
          (live ? '<span class="sb-live"><i></i>' + (st.displayClock || 'مباشر') + '</span>'
                : (post ? '<span class="sb-ft">انتهت</span>' : '<span class="sb-time">' + timeAr(c.date || ev.date) + '</span>')) +
          '</div><div class="sb-team sb-team--a">' + a.team.displayName + '</div></div>' +
          ((c.venue && c.venue.fullName) ? '<div class="sb-meta">' + c.venue.fullName + '</div>' : '');
      }).join('');
    });
  }

  function nbaStandings() {
    get('https://site.api.espn.com/apis/v2/sports/basketball/nba/standings').then(function (d) {
      var box = $('#bk-standings');
      if (!d || !d.children) { box.innerHTML = '<div class="sb-empty">مفيش ترتيب متاح دلوقتي.</div>'; return; }
      box.innerHTML = d.children.map(function (conf) {
        var rows = (conf.standings && conf.standings.entries || []).map(function (e, i) {
          var s = {}; (e.stats || []).forEach(function (x) { s[x.name] = x.value; });
          return { seed: s.playoffSeed || i + 1, team: e.team.displayName, w: s.wins, l: s.losses, pct: s.winPercent };
        }).sort(function (a, b) { return a.seed - b.seed; });
        return '<div class="sb-league"><div class="sb-league__h">' + (conf.name || '') + '</div>' +
          '<div class="st-wrap"><table class="st"><thead><tr><th>#</th><th class="st-team">الفريق</th><th>فوز</th><th>خسارة</th><th>%</th></tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr><td class="st-rank">' + r.seed + '</td><td class="st-team">' + r.team + '</td><td>' + r.w +
              '</td><td>' + r.l + '</td><td class="st-pts">' + (r.pct == null ? '-' : r.pct.toFixed(3).replace(/^0/, '')) + '</td></tr>';
          }).join('') + '</tbody></table></div></div>';
      }).join('');
    });
  }

  /* ---------------- التابات ---------------- */
  function tabs() {
    var box = $('#hub-tabs');
    $$('.hub__tab', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var want = b.getAttribute('data-sport');
        $$('.hub__tab', box).forEach(function (x) { x.classList.toggle('is-on', x === b); });
        $$('.hub__panel').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== want; });
        if (want === 'basket' && !bk.loaded) { bk.loaded = true; nbaMatches(); nbaStandings(); }
        if (want === 'football' && !fb.loaded) { fb.loaded = true; fbTabs(); fbRefresh(); }
      });
    });
    $$('#fb-views .hub__sub-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-view');
        $$('#fb-views .hub__sub-btn').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        $('#fb-matches').hidden = v !== 'matches';
        $('#fb-table').hidden = v !== 'table';
        if (v === 'table') showTable(stCurrent);
      });
    });
  }

  function boot() {
    if (!$('#hub-tabs')) return;
    tabs(); fbLeagues(); fbTabs(); fbRefresh();
    get('egypt.json').then(function (d) {
      var box = $('#sb-egypt');
      if (!d || !d.fixtures || !d.fixtures.length) { box.innerHTML = '<div class="sb-empty">مفيش ماتشات مصرية مسجلة دلوقتي.</div>'; return; }
      box.innerHTML = '<div class="sb-league">' + d.fixtures.map(function (f) {
        var live = f.status === 'live', done = f.status === 'done';
        var mid = (done || live) ? (f.score || '—') : (f.time || '—');
        return '<div class="sb-row' + (live ? ' is-live' : (done ? ' is-done' : '')) + '">' +
          '<div class="sb-team sb-team--h">' + (f.home || '') + '</div>' +
          '<div class="sb-mid"><b>' + mid + '</b>' + (live ? '<span class="sb-live"><i></i>مباشر</span>' : (done ? '<span class="sb-ft">انتهت</span>' : '')) + '</div>' +
          '<div class="sb-team sb-team--a">' + (f.away || '') + '</div></div>' +
          ((f.round || f.venue) ? '<div class="sb-meta">' + [f.round, f.venue].filter(Boolean).join(' · ') + '</div>' : '');
      }).join('') + '</div><div class="sb-note">' + (d.note || '') + (d.updated ? ' — آخر تحديث: ' + d.updated : '') + '</div>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
