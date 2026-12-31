/* مركز الرياضة: تاب للألعاب + ماتشات وترتيب مباشر
   المصادر: ESPN public API (بدون مفتاح، CORS مفتوح) + egypt.json للدوري المصري.
   مفيش أي رقم مكتوب بإيدنا: كل حاجة بتيجي من الـAPI أو من ملفات الموقع. */
(function () {
  'use strict';

  var COMP = {
    'English Premier League': ['الدوري الإنجليزي', 10], 'LALIGA': ['الدوري الإسباني', 20],
    'Liga Portugal': ['الدوري البرتغالي', 61], 'Liga Portugal 2': ['دوري الدرجة الثانية البرتغالي', 61],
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
    /* أندية أفريقية كانت بتترسم بالحروف العربي بالترجمة الحرفية — الأسماء المتعارف عليها */
    'Maghreb As De Fès': 'المغرب الفاسي', 'Maghreb de Fès': 'المغرب الفاسي', 'MAgreb de Fès': 'المغرب الفاسي',
    'RSB Berkane': 'نهضة بركان', 'Renaissance Berkane': 'نهضة بركان',
    'Club Africain': 'النادي الإفريقي', 'Horoya': 'هوريا', 'Horoya AC': 'هوريا',
    'ASKO Kara': 'أسكو دو كارا', 'Al Ahli Tripoli': 'الأهلي طرابلس', 'Azam FC': 'أزام',
    'CD Primeiro de Agosto': 'بريميرو دي أجوستو', 'Red Arrows': 'ريد أروز',
    'Singida Black Stars': 'سينجيدا بلاك ستارز', 'TP Mazembe': 'مازيمبي',
    'Al Merrikh': 'المريخ', 'Al Merreikh': 'المريخ', 'Etoile du Sahel': 'النجم الساحلي',
    'CS Sfaxien': 'الصفاقسي', 'USM Alger': 'اتحاد العاصمة', 'JS Kabylie': 'شبيبة القبائل',
    'ASEC Mimosas': 'أسيك ميموزا', 'Enyimba': 'إنييمبا', 'Orlando Pirates': 'أورلاندو بايرتس',
    'Sekhukhune United': 'سيكوخوني يونايتد', 'Stellenbosch': 'ستيلينبوش', 'Pyramids': 'بيراميدز',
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
  /* أسماء الأندية المتعارف عليها عند الجمهور المصري (أوروبا/تركيا/أفريقيا) */
  Object.assign(TEAM_AR, {
    'Azam FC': 'عزام', 'Azam': 'عزام',
    'SC Freiburg': 'فرايبورج', '1. FC Union Berlin': 'أونيون برلين', 'TSG Hoffenheim': 'هوفنهايم', 'Schalke 04': 'شالكه',
    'Colombe Sportiv Du Dja Et Lobo': 'كولومبي سبور', 'Wiliete SC': 'ويلييتي سبورت', 'FC Nouadhibou': 'نواذيبو', 'Réal Bamako': 'ريال باماكو',
    'Associação Black Bulls': 'بلاك بولز', 'Club Sportif Sfaxien': 'الصفاقسي', 'Castanet': 'كاستانيت', 'AS Nancy Lorraine': 'نانسي',
    'Paris FC': 'باريس إف سي', 'Sochaux': 'سوشو', 'Sablé FC': 'سابلي', 'Valenciennes': 'فالنسيان',
    'Bressuire': 'بريسوير', 'Anglet Genets': 'أنجليه جينيه', 'FC Fleury 91': 'فلوري 91', 'Concarneau': 'كونكارنو',
    'Pays de Saint-Omer': 'باي دي سان أومير', 'Racing Besancon': 'بيسانسون', 'Riviera': 'ريفييرا', 'AS Monaco': 'موناكو',
    'US Marseille Endoume': 'مارسيليا إندوم', 'Bourg-Peronnas': 'بورج بيروناس', 'Reipertswiller': 'رايبرتسفيلر', 'NEC Nijmegen': 'نيميخن',
    'ADO Den Haag': 'دن هاج', 'Feyenoord Rotterdam': 'فينورد', 'FC Twente': 'تفينتي', 'SC Cambuur': 'كامبور',
    'FC Groningen': 'جرونينجن', 'Go Ahead Eagles': 'جو أهيد إيجلز', 'Ajax Amsterdam': 'أياكس', 'PEC Zwolle': 'زفوله',
    'Deportivo': 'ديبورتيفو لاكورونيا', 'Albacete': 'ألباسيتي', 'Tenerife': 'تينيريفي', 'FC Andorra': 'أندورا',
    'Cádiz': 'قادس', 'Sporting Gijón': 'سبورتينج خيخون', 'Castellón': 'كاستيون', 'Granada': 'غرناطة',
    'RC Celta Fortuna': 'سيلتا فورتونا', 'Eldense': 'إلدينسي', 'C.D. Nacional': 'ناسيونال', 'Moreirense': 'موريرينسي',
    'Estrela': 'إستريلا', 'Maritimo': 'ماريتيمو', 'Santa Clara': 'سانتا كلارا', 'Vitória de Guimaraes': 'فيتوريا جيماريش',
    'Rio Ave': 'ريو أفي', 'FC Famalicao': 'فاماليكاو', 'FC Porto': 'بورتو', 'Académico de Viseu': 'أكاديميكو فيزيو',
    'Estoril': 'إستوريل', 'Venezia': 'فينيسيا', 'Genclerbirligi': 'جينتشلر بيرليغي', 'Çorum FK': 'تشوروم',
    'Samsunspor': 'سامسون سبور', 'Gaziantep FK': 'غازي عنتاب', 'Caykur Rizespor': 'ريزه سبور', 'Kocaelispor': 'كوجالي سبور'
  });

  // فرق ظهرت في الجداول/الماتشات — أسماء عربية متعارف عليها
  var EXTRA_AR = {
    /* أندية بتظهر كتير في البطولات الأوروبية والأفريقية — أسماء عربية معتمدة */
    'SC Paderborn 07': 'بادربورن', 'Paderborn': 'بادربورن', 'FC Cologne': 'كولونيا', 'Cologne': 'كولونيا',
    'SV Elversberg': 'إلفرسبيرغ', 'Hamburg SV': 'هامبورغ', 'Hamburger SV': 'هامبورغ',
    '1. FC Union Berlin': 'أونيون برلين', 'Union Berlin': 'أونيون برلين', 'TSG Hoffenheim': 'هوفنهايم',
    'Schalke 04': 'شالكه', 'Venezia': 'فينيسيا', 'Palermo': 'باليرمو', 'Ajax Amsterdam': 'أياكس أمستردام',
    'Lincoln Red Imps': 'لينكولن ريد إيمبس', 'Mjällby AIF': 'ميالبي', 'Borac Banja Luka': 'بوراك بانيا لوكا',
    'Riga FC': 'ريجا', 'Egnatia': 'إغناتيا', 'CSKA Sofia': 'سسكا صوفيا', 'FC Thun': 'ثون',
    'FC Lugano': 'لوغانو', 'Sint-Truidense': 'سينت ترويدن', 'Hajduk Split': 'هايدوك سبليت',
    'FC Nordsjælland': 'نوردسيالاند', 'KuPS Kuopio': 'كووبس كوبيو', 'Kairat Almaty': 'كايرات ألماتي',
    "Inter D'Escaldes": 'إنتر إسكالديش', 'AGF': 'آرهوس', 'Jablonec': 'يابلونيتش', 'Iberia 1999': 'إيبيريا 1999',
    'KAA Gent': 'غينت', 'SK Brann': 'بران', 'Kauno Zalgiris': 'كاونو جالغيريس', 'Pafos': 'بافوس',
    'Heart of Midlothian': 'هارتس', 'Universitatea Craiova': 'كرايوفا', 'F.C. København': 'كوبنهاغن',
    'FC Copenhagen': 'كوبنهاغن', 'AS Maniema Union': 'مانييما يونيون', 'Fleetwood Town': 'فليتوود تاون',
    'Colombe Sportiv Du Dja Et Lobo': 'كولومب سبور', 'Wiliete SC': 'ويلييتي', 'FC Nouadhibou': 'نواذيبو',
    'Réal Bamako': 'ريال باماكو', 'Associação Black Bulls': 'بلاك بولز', 'USM Alger': 'اتحاد الجزائر',
    'Club Sportif Sfaxien': 'الصفاقسي', 'Paris FC': 'باريس إف سي', 'Troyes': 'تروا', 'Le Mans': 'لومان',
    'AJ Auxerre': 'أوكسير', 'Orléans': 'أورليان', 'Annecy': 'أنسي', 'Valenciennes': 'فالسيان',
    'Sochaux': 'سوشو', 'AS Nancy Lorraine': 'نانسي', 'Concarneau': 'كونكارنو', 'Bourg-Peronnas': 'بورغ بيروناس',
    'Barnsley': 'بارنسلي', 'Milton Keynes Dons': 'ميلتون كينز دونز', 'Doncaster Rovers': 'دونكاستر روفرز',
    'Peterborough United': 'بيتربره يونايتد', 'Notts County': 'نوتس كاونتي', 'Colchester United': 'كولشيستر يونايتد',
    'Port Vale': 'بورت فايل', 'Barrow': 'بارو', 'Forest Green Rovers': 'فورست جرين روفرز',
    'Dunfermline Athletic': 'دنفرملاين أثلتيك', 'Greenock Morton': 'جرينوك مورتون', 'Adelaide United FC': 'أديلايد يونايتد',
    'Brisbane Roar': 'بريسبان رور', 'Antequera CF': 'أنتقيرة', 'FC Cartagena': 'كارتاخينا',
    'Once Caldas': 'أونسي كالداس', 'América de Cali': 'أمريكا دي كالي', 'Zamora CF': 'زامورا',
    'CE Europa': 'أوروبا', 'Bradford City': 'برادفورد سيتي', 'Hull City': 'هال سيتي',
    'South African Premiership': 'الدوري الجنوب أفريقي',
    'Mamelodi Sundowns': 'صن داونز', 'Kaizer Chiefs': 'كايزر تشيفز', 'TS Galaxy': 'تي إس جالاكسي',
    'Kruger United': 'كروجر يونايتد', 'Siwelele': 'سيويليلي', 'Chippa United': 'تشيبا يونايتد',
    'AmaZulu': 'أمازولو', 'Stellenbosch': 'ستيلينبوش', 'Milford': 'ميلفورد', 'Durban City': 'ديربان سيتي',
    'Marumo Gallants': 'مارومو جالانتس', 'Orlando Pirates': 'أورلاندو بيراتس', 'Sekhukhune United': 'سيكوخوني يونايتد',
    'Polokwane City': 'بولوكواني سيتي', 'Golden Arrows': 'جولدن أروز', 'Richards Bay': 'ريتشاردز باي',
    'SuperSport United': 'سوبر سبورت يونايتد', 'Cape Town City': 'كيب تاون سيتي', 'Ajax Cape Town': 'أياكس كيب تاون',
    'Bloemfontein Celtic': 'بلومفونتين سلتيك', 'Free State Stars': 'فري ستيت ستارز',
    // NBA
    'Atlanta Hawks': 'أتلانتا هوكس', 'Boston Celtics': 'بوسطن سلتيكس', 'Brooklyn Nets': 'بروكلين نيتس',
    'Charlotte Hornets': 'شارلوت هورنتس', 'Chicago Bulls': 'شيكاغو بولز', 'Cleveland Cavaliers': 'كليفلاند كافالييرز',
    'Dallas Mavericks': 'دالاس مافريكس', 'Denver Nuggets': 'دنفر ناجتس', 'Detroit Pistons': 'ديترويت بيستونز',
    'Golden State Warriors': 'جولدن ستيت ووريورز', 'Houston Rockets': 'هيوستن روكتس', 'Indiana Pacers': 'إنديانا بيسرز',
    'LA Clippers': 'لوس أنجلوس كليبرز', 'Los Angeles Clippers': 'لوس أنجلوس كليبرز', 'Los Angeles Lakers': 'لوس أنجلوس ليكرز',
    'Memphis Grizzlies': 'ممفيس جريزليس', 'Miami Heat': 'ميامي هيت', 'Milwaukee Bucks': 'ميلووكي باكس',
    'Minnesota Timberwolves': 'مينيسوتا تمبروولفز', 'New Orleans Pelicans': 'نيو أورليانز بيليكانز',
    'New York Knicks': 'نيويورك نيكس', 'Oklahoma City Thunder': 'أوكلاهوما سيتي ثاندر',
    'Orlando Magic': 'أورلاندو ماجيك', 'Philadelphia 76ers': 'فيلادلفيا سفنتي سيكسرز',
    'Phoenix Suns': 'فينيكس صنز', 'Portland Trail Blazers': 'بورتلاند تريل بليزرز',
    'Sacramento Kings': 'ساكرامنتو كينجز', 'San Antonio Spurs': 'سان أنطونيو سبيرز',
    'Toronto Raptors': 'تورونتو رابترز', 'Utah Jazz': 'يوتا جاز', 'Washington Wizards': 'واشنطن ويزاردز',
    'Eastern Conference': 'المنطقة الشرقية', 'Western Conference': 'المنطقة الغربية'
  };

  // نقل صوتي عربي لأي اسم لاتيني مش في القاموس (مفيش إنجليزي على الشاشة)
  var TRANS = [['sch', 'ش'], ['tch', 'تش'], ['ch', 'تش'], ['sh', 'ش'], ['th', 'ث'], ['ph', 'ف'],
    ['kh', 'خ'], ['gh', 'غ'], ['ck', 'ك'], ['qu', 'كو'], ['oo', 'و'], ['ee', 'ي'], ['ea', 'ي'],
    ['ai', 'اي'], ['ay', 'اي'], ['ou', 'و'], ['ow', 'و'], ['oa', 'و'], ['ie', 'ي'], ['ei', 'اي'],
    ['au', 'او'], ['ue', 'و'], ['ui', 'وي'], ['oi', 'وي'], ['a', 'ا'], ['b', 'ب'], ['c', 'ك'],
    ['d', 'د'], ['e', 'ي'], ['f', 'ف'], ['g', 'ج'], ['h', 'ه'], ['i', 'ي'], ['j', 'ج'], ['k', 'ك'],
    ['l', 'ل'], ['m', 'م'], ['n', 'ن'], ['o', 'و'], ['p', 'ب'], ['q', 'ك'], ['r', 'ر'], ['s', 'س'],
    ['t', 'ت'], ['u', 'و'], ['v', 'ف'], ['w', 'و'], ['x', 'كس'], ['y', 'ي'], ['z', 'ز']];

  // كلمات إنجليزية متكررة في أسماء الأندية — بنكتبها بالعربي المتعارف عليه
  var WORD_AR = {
    'united': 'يونايتد', 'city': 'سيتي', 'town': 'تاون', 'county': 'كاونتي', 'rovers': 'روفرز',
    'wanderers': 'واندررز', 'albion': 'ألبيون', 'athletic': 'أتلتيك', 'argyle': 'أرجيل',
    'forest': 'فورست', 'hotspur': 'هوتسبير', 'wednesday': 'وينزدي', 'north': 'نورث', 'end': 'إند',
    'park': 'بارك', 'rangers': 'رينجرز', 'sporting': 'سبورتنج', 'club': 'كلوب', 'real': 'ريال',
    'atletico': 'أتلتيكو', 'deportivo': 'ديبورتيفو', 'bay': 'باي', 'star': 'ستار', 'stars': 'ستارز',
    'arrows': 'أروز', 'galaxy': 'جالاكسي', 'district': 'ديستريكت', 'township': 'تاونشيب',
    'academy': 'أكاديمي', 'college': 'كوليدج', 'university': 'يونيفرستي', 'beach': 'بيتش',
    'harbour': 'هاربر', 'harbor': 'هاربر', 'valley': 'فالي', 'hill': 'هيل', 'hills': 'هيلز',
    'east': 'إيست', 'west': 'ويست', 'south': 'ساوث', 'central': 'سنترال', 'royal': 'رويال',
    'dynamo': 'دينامو', 'dynamos': 'ديناموز', 'olympique': 'أولمبيك', 'olympic': 'أولمبيك',
    'racing': 'راسينج', 'rapid': 'رابيد', 'sportive': 'سبورتيف', 'esperance': 'الترجي',
    'young': 'يانج', 'boys': 'بويز', 'africans': 'أفريكانز', 'sundowns': 'صن داونز',
    'pirates': 'بيراتس', 'chiefs': 'تشيفز', 'royals': 'رويالز', 'warriors': 'ووريورز',
    'kings': 'كينجز', 'queens': 'كوينز', 'victoria': 'فيتوريا', 'victory': 'فيكتوري',
    'junction': 'جنكشن', 'station': 'ستيشن', 'gate': 'جيت', 'bridge': 'بريدج', 'brook': 'بروك',
    'field': 'فيلد', 'ford': 'فورد', 'ton': 'تون', 'ley': 'لي', 'ham': 'هام', 'mouth': 'ماوث',
    'chester': 'تشستر', 'shire': 'شير', 'pool': 'بول', 'port': 'بورت', 'dale': 'ديل',
    'borough': 'بره', 'burgh': 'بره', 'burgh': 'بره', 'borough': 'بره',
    'peterborough': 'بيتربره', 'huddersfield': 'هدرسفيلد', 'colchester': 'كولشيستر',
    'wolverhampton': 'وولفرهامبتون', 'middlesbrough': 'ميدلسبره', 'scunthorpe': 'سكونثورب',
    'loughborough': 'لوفبره', 'notts': 'نوتس', 'wimbledon': 'ويمبلدون', 'keynes': 'كينز', 'ross': 'روس', 'nottingham': 'نوتنجهام', 'sheffield': 'شيفيلد', 'cardiff': 'كارديف', 'kilmarnock': 'كيلمارنوك', 'st mirren': 'سانت ميرين'
  };

  function transWord(w) {
    var lw = w.toLowerCase().replace(/[^a-z]/g, '');
    if (WORD_AR[lw]) return WORD_AR[lw];
    var s = w.toLowerCase().replace(/[^a-z]/g, '');
    if (!s) return '';
    // شوية قواعد للنهايات الشائعة في أسماء الأندية
    s = s.replace(/e$/, '');
    var out = '', i = 0;
    while (i < s.length) {
      var hit = null;
      for (var k = 0; k < TRANS.length; k++) {
        if (s.substr(i, TRANS[k][0].length) === TRANS[k][0]) { hit = TRANS[k]; break; }
      }
      if (hit) { out += hit[1]; i += hit[0].length; } else { i++; }
    }
    var dedup = '';
    for (var q = 0; q < out.length; q++) if (out[q] !== dedup[dedup.length - 1]) dedup += out[q];
    out = dedup;   // الحروف المكررة
    out = out.replace(/يي/g, 'ي');
    return out;
  }

  function transName(name) {
    return String(name).split(/\s+/).map(function (w) {
      if (/^(FC|CF|SC|AC|AFC|CD|UD|SV|SK|BK|IF|FF|SV|TS|AS|US|RC)$/i.test(w)) return '';
      return transWord(w);
    }).filter(Boolean).join(' ');
  }

  /* أسماء الأندية المصرية والأفريقية زي ما الجمهور في مصر بيتكلمها —
     (الترجمة الحرفية كانت بتطلع أسماء غريبة زي «تالاي يل جايش» و«يل داخليا») */
  Object.assign(TEAM_AR, {
    'Talaea El Gaish': 'طلائع الجيش', 'Tala\'ea El Gaish': 'طلائع الجيش', 'El Gaish': 'طلائع الجيش',
    'Baladeyet El Mahalla': 'بلدية المحلة', 'Baladeyet Al Mahalla': 'بلدية المحلة',
    'Ittihad Alexandria': 'الاتحاد السكندري', 'Al Ittihad Alexandria': 'الاتحاد السكندري', 'Ittihad El Shorta': 'اتحاد الشرطة',
    'El Dakhleya': 'الداخلية', 'Dakhleya': 'الداخلية',
    'Al Mokawloon': 'المقاولون العرب', 'Al Mokawloon Al Arab': 'المقاولون العرب', 'Arab Contractors': 'المقاولون العرب', 'El Mokawloon': 'المقاولون العرب',
    'Asyut Petroleum': 'بترول أسيوط', 'Asyut Petrol': 'بترول أسيوط', 'Asuit Petroleum': 'بترول أسيوط',
    'Wadi Degla': 'وادي دجلة', 'Wadi Degla FC': 'وادي دجلة',
    'El Qanah': 'القناة', 'Qanah': 'القناة', 'El Qana': 'القناة',
    'Abou Qir Semad': 'أبو قير للأسمدة', 'Abu Qir Fertilizers': 'أبو قير للأسمدة', 'Abou Qir Fertilizers': 'أبو قير للأسمدة',
    'El Sharkia': 'الشرقية', 'Sharqia': 'الشرقية', 'El Sharkeya': 'الشرقية',
    'Future FC': 'مودرن فيوتشر', 'Modern Future': 'مودرن فيوتشر',
    'Suez Montakhab': 'منتخب السويس', 'Suez': 'منتخب السويس',
    'National Bank': 'البنك الأهلي', 'National Bank of Egypt FC': 'البنك الأهلي',
    'Zed': 'زد', 'Zed FC': 'زد',
    'Ismaily SC': 'الإسماعيلي', 'Al Ismaily': 'الإسماعيلي',
    'Al Masry SC': 'المصري', 'Masry': 'المصري',
    'Smouha SC': 'سموحة',
    'Orlando Pirates': 'أورلاندو بايرتس', 'Raja Casablanca': 'الرجاء البيضاوي', 'Raja CA': 'الرجاء البيضاوي',
    'USM Alger': 'اتحاد العاصمة', 'USM Algiers': 'اتحاد العاصمة',
    'Colombe Sportiv Du Dja Et Lobo': 'كولومبي سبور', 'Colombe Sportive': 'كولومبي سبور', 'Colombe Sportiv': 'كولومبي سبور',
    'Wiliete SC': 'ويلييتي سبورت', 'Wiliete': 'ويلييتي سبورت',
    'FC Nouadhibou': 'نواذيبو', 'Nouadhibou': 'نواذيبو',
    'Réal Bamako': 'ريال باماكو', 'Real Bamako': 'ريال باماكو',
    'Associação Black Bulls': 'بلاك بولز', 'Black Bulls': 'بلاك بولز',
    'Mamelodi Sundowns': 'صن داونز', 'Sundowns': 'صن داونز',
    'Young Africans': 'يانج أفريكانز', 'Yanga': 'يانج أفريكانز',
    'Espérance de Tunis': 'الترجي', 'Esperance': 'الترجي', 'Esperance de Tunis': 'الترجي',
    'Petro Atlético': 'بترو أتلتيكو', 'Petro Atletico': 'بترو أتلتيكو',
    'CR Belouizdad': 'شباب بلوزداد', 'MC Alger': 'مولودية الجزائر', 'MC Algiers': 'مولودية الجزائر',
    'ASEC Mimosas': 'أسيك ميموزا', 'TP Mazembe': 'مازيمبي', 'Simba SC': 'سيمبا',
    'Al Hilal Omdurman': 'الهلال السوداني', 'Al Merrikh': 'المريخ'
  });

  var TEAM_KEYS_LOW = null;
  function buildKeysLow() {
    TEAM_KEYS_LOW = {};
    Object.keys(TEAM_AR).forEach(function (k) { TEAM_KEYS_LOW[k.toLowerCase()] = TEAM_AR[k]; });
    Object.keys(EXTRA_AR).forEach(function (k) { TEAM_KEYS_LOW[k.toLowerCase()] = EXTRA_AR[k]; });
  }

  /* الاسم العربي بس لو عندنا اسم معتمد للفريق؛ غير كده بنسيب الاسم الأصلي زي ما هو
     (أحسن من نطق عربي مخترع يخلي الفريق مش معروف) */
  function arTeam(name) {
    if (!name) return '';
    var n = String(name).trim();
    if (!/[A-Za-z]/.test(n)) return n;                 // عربي أصلاً
    if (TEAM_AR[n]) return TEAM_AR[n];
    if (EXTRA_AR[n]) return EXTRA_AR[n];
    if (!TEAM_KEYS_LOW) buildKeysLow();
    var low = n.toLowerCase();
    if (TEAM_KEYS_LOW[low]) return TEAM_KEYS_LOW[low];
    var stripped = n.replace(/\b(FC|CF|SC|AC|AFC|SV|SK|BK|IF|FF|CD|UD|RC|AS|US|TS|CP)\b/gi, '').replace(/\s+/g, ' ').trim();
    if (stripped && stripped !== n) {
      if (TEAM_AR[stripped]) return TEAM_AR[stripped];
      if (EXTRA_AR[stripped]) return EXTRA_AR[stripped];
      var sl = stripped.toLowerCase();
      if (TEAM_KEYS_LOW[sl]) return TEAM_KEYS_LOW[sl];
    }
    return arText(n);
  }

  function teamAr(name) { return arTeam(name); }

  /* ---------- تحويل أي اسم لاتيني لعربي ----------
     زياد بيرفض أي نص إنجليزي يظهر للزائر، فأي اسم مش في القاموس بيترسم بالحروف العربي */
  var TR_MULTI = [
    ['tch', 'تش'], ['sch', 'ش'], ['ch', 'تش'], ['sh', 'ش'], ['th', 'ث'], ['ph', 'ف'],
    ['kh', 'خ'], ['gh', 'غ'], ['dj', 'ج'], ['ou', 'و'], ['oo', 'و'], ['ea', 'ي'],
    ['ee', 'ي'], ['ie', 'ي'], ['ai', 'اي'], ['ay', 'اي'], ['ei', 'ي'], ['ey', 'ي'],
    ['oa', 'و'], ['au', 'او'], ['aw', 'او'], ['ue', 'و'], ['ui', 'وي'], ['qu', 'ك']
  ];
  var TR_ONE = {
    a: 'ا', b: 'ب', c: 'ك', d: 'د', e: 'ي', f: 'ف', g: 'ج', h: 'ه', i: 'ي', j: 'ج',
    k: 'ك', l: 'ل', m: 'م', n: 'ن', o: 'و', p: 'ب', q: 'ك', r: 'ر', s: 'س', t: 'ت',
    u: 'و', v: 'ف', w: 'و', x: 'كس', y: 'ي', z: 'ز',
    '\u00e0': 'ا', '\u00e1': 'ا', '\u00e2': 'ا', '\u00e4': 'ا', '\u00e5': 'ا',
    '\u00e9': 'ي', '\u00e8': 'ي', '\u00ea': 'ي', '\u00eb': 'ي',
    '\u00ed': 'ي', '\u00ec': 'ي', '\u00ee': 'ي', '\u00ef': 'ي',
    '\u00f3': 'و', '\u00f2': 'و', '\u00f4': 'و', '\u00f6': 'و', '\u00f8': 'و',
    '\u00fa': 'و', '\u00f9': 'و', '\u00fb': 'و', '\u00fc': 'و',
    '\u00e7': 'س', '\u00f1': 'ن', '\u00df': 'س', '\u00e6': 'اي', '\u0151': 'و', '\u0171': 'و'
  };
  function translit(txt) {
    var t = String(txt == null ? '' : txt);
    if (!/[A-Za-z\u00c0-\u024f]/.test(t)) return t;
    t = t.toLowerCase();
    var out = '', i = 0;
    while (i < t.length) {
      var ch3 = t.substr(i, 3), ch2 = t.substr(i, 2);
      var hit = null;
      for (var k = 0; k < TR_MULTI.length; k++) {
        if (ch3 === TR_MULTI[k][0]) { hit = TR_MULTI[k]; break; }
      }
      if (!hit) {
        for (var k2 = 0; k2 < TR_MULTI.length; k2++) {
          if (ch2 === TR_MULTI[k2][0]) { hit = TR_MULTI[k2]; break; }
        }
      }
      if (hit) { out += hit[1]; i += hit[0].length; continue; }
      var c = t.charAt(i);
      if (TR_ONE[c]) { out += TR_ONE[c]; i++; continue; }
      if (/[0-9]/.test(c)) { out += c; i++; continue; }
      out += (c === ' ' || c === '-' || c === '\'') ? c : ' ';
      i++;
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  /* استادات مشهورة بأسمائها العربي */
  var VENUE_AR = {
    'cairo international stadium': 'استاد القاهرة الدولي',
    'cairo stadium': 'استاد القاهرة الدولي',
    'san siro': 'سان سيرو',
    'giuseppe meazza': 'جوزيبي مياتزا',
    'stade olympique de rades': 'الملعب الأولمبي برادس',
    'stade municipal de berkane': 'الملعب البلدي ببركان',
    'stade prince moulay abdallah': 'ملعب الأمير مولاي عبد الله',
    'june stadium': 'استاد جونيو (الدفاع الجوي)',
    'national heroes stadium': 'استاد الأبطال الوطني',
    'estadio 11 de novembro': 'استاد 11 نوفمبر',
    'stade d\'honneur de meknes': 'ملعب الشرف بمكناس'
  };
  function arText(txt) {
    var t = String(txt == null ? '' : txt).trim();
    if (!t || !/[A-Za-z\u00c0-\u024f]/.test(t)) return t;
    var low = t.toLowerCase();
    if (VENUE_AR[low]) return VENUE_AR[low];
    return translit(t);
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
  /* يوم الماتش بتوقيت القاهرة — أساس فلترة التابات */
  function dayKeyCairo(ts) {
    var d = new Date(ts || '');
    if (!isFinite(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' })
        .format(d).replace(/-/g, '');
    } catch (e) { return ''; }
  }
  function shiftDate(base, days) {
    var d = new Date(base.slice(0, 4) + '-' + base.slice(4, 6) + '-' + base.slice(6, 8) + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return '' + d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate());
  }
  /* وقت الماتش بأرقام لاتينية + ص/م (أوضح في القراية من الأرقام الهندية) */
  function timeAr(iso) {
    var h, mi;
    try {
      var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso)).split(':');
      h = parseInt(p[0], 10); mi = p[1];
    } catch (e) { var d = new Date(iso); h = d.getHours(); mi = pad(d.getMinutes()); }
    var sfx = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + mi + ' ' + sfx;
  }
  function dateAr(iso) {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', weekday: 'short', day: 'numeric', month: 'long' }).format(new Date(iso));
    } catch (e) { return ''; }
  }
  function get(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* آخر نسخة ناجحة لكل يوم بتتخزن في المتصفح، عشان الصفحة ماتفضلش «بيتحمّل» لو المصدر وقع */
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function clockOf(ts) {
    try { return new Date(ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }).replace(/\u200f/g, ''); }
    catch (e) { var d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  }
  function newestCache() {
    var best = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf('ezfb:day:') !== 0) continue;
        var v = lsGet(k);
        if (v && v.ts && v.ts > best) best = v.ts;
      }
    } catch (e) {}
    return best;
  }
  var loadTimers = {};
  function armLoad(box, kind, onTimeout) {
    clearTimeout(loadTimers[kind]);
    if (!box) return;
    loadTimers[kind] = setTimeout(function () { if (box.getAttribute('data-loaded') !== '1') onTimeout(); }, 10000);
  }
  function clearLoad(kind) { clearTimeout(loadTimers[kind]); }

  /* ---------------- كرة القدم: ماتشات ---------------- */
  var fb = { date: null, timer: null, view: 'today', loadedOnce: false };

  var COMP_CI = null;
  function compLookup(name) {
    if (COMP[name]) return COMP[name];
    if (!COMP_CI) {
      COMP_CI = {};
      Object.keys(COMP).forEach(function (k) { COMP_CI[k.toLowerCase()] = COMP[k]; });
    }
    return COMP_CI[String(name).toLowerCase()] || null;
  }
  function compInfo(alt) {
    if (!alt) return null;
    var parts = String(alt).split(',');
    var hit = compLookup(parts[0].trim());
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
      hLogo: espnLogo(home.team), aLogo: espnLogo(away.team),
      hs: home.score, as: away.score, state: ty.state, clock: st.displayClock || '', kickoff: c.date || ev.date,
      venue: (c.venue && (c.venue.fullName || c.venue.displayName)) || '',
      city: (c.venue && c.venue.address && c.venue.address.city) || '', round: info.round,
      dateAr: dateAr(c.date || ev.date), id: ev.id };
  }

  /* أسماء الملاعب والمدن بالعربي. أي ملعب/مدينة مش في الخريطة = مفيش مكان،
     وممنوع يتعرض أي نص لاتيني للزائر. الماتشات المصرية والأفريقية بتيجي من فيل جول
     بأسماء ملاعب عربية أصلاً. */
  var STADIUM_AR = {
    'old trafford': 'أولد ترافورد',
    'st. james\' park': 'سانت جيمس بارك',
    'st james\' park': 'سانت جيمس بارك',
    'villa park': 'فيلا بارك',
    'craven cottage': 'كرافن كوتيدج',
    'selhurst park': 'سيلهيرست بارك',
    'tottenham hotspur stadium': 'استاد توتنهام هوتسبير',
    'stamford bridge': 'ستامفورد بريدج',
    'portman road': 'بورتمان رود',
    'the mkm stadium': 'استاد إم كي إم',
    'hill dickinson stadium': 'استاد هيل ديكنسون',
    'coventry building society arena': 'كوفنتري أرينا',
    'molineux stadium': 'مولينو',
    'the hawthorns': 'ذا هاوثورنز',
    'vicarage road': 'فيكارج رود',
    'turf moor': 'تيرف مور',
    'bramall lane': 'برامال لين',
    'the valley': 'ذا فالي',
    'the den': 'ذا دِن',
    'london stadium': 'استاد لندن',
    'kenilworth road': 'كينيلورث رود',
    'cardiff city stadium': 'استاد كارديف سيتي',
    'swansea.com stadium': 'استاد سوانزي',
    'st. mary\'s stadium': 'استاد ساوثهامبتون',
    'riverside stadium': 'استاد ميدلزبره',
    'pride park': 'برايد بارك',
    'deepdale': 'ديبديل',
    'ewood park': 'إيوود بارك',
    'ashton gate': 'أشتون جيت',
    'carrow road': 'كارو رود',
    'portman road stadium': 'بورتمان رود',
    'san mamés': 'سان ماميس',
    'san siro': 'سان سيرو',
    'estádio da luz': 'استاد النور',
    'estádio josé alvalade': 'استاد خوسيه ألفالادي',
    'estádio do dragão': 'استاد دراغاو',
    'estádio municipal de braga': 'استاد براغا البلدي',
    'estádio do marítimo': 'استاد ماريتيمو',
    'estádio cidade de barcelos': 'استاد بارسيلوس',
    'estádio de são miguel': 'استاد ساو ميغيل',
    'estádio municipal 22 de junho': 'استاد فاماليكاو',
    'estádio do rio ave': 'استاد ريو أفي',
    'celtic park': 'سلتيك بارك',
    'tynecastle park': 'تاينكاسل بارك',
    'falkirk stadium': 'استاد فالكيرك',
    'prince abdullah al-faisal stadium': 'استاد الأمير عبدالله الفيصل',
    'prince faisal bin fahd stadium': 'استاد الأمير فيصل بن فهد',
    'al-awwal park': 'الأول بارك',
    'papara park': 'بابارا بارك',
    'jan breydel stadium': 'استاد يان برايدل',
    'ghelamco arena': 'غيلامكو أرينا',
    'cegeka arena': 'سيغيكا أرينا',
    'lotto park': 'لوتو بارك',
    'stade maurice dufrasne': 'استاد موريس ديفراسن',
    'king power at den dreef stadion': 'استاد دين دريف',
    'afas stadion': 'أفاس استاديون',
    'guldensporenstadion': 'غولدنسبورن',
    'easi arena': 'إيزي أرينا',
    'georgios karaiskakis stadium': 'استاد كارايسكاكيس'
  };
  var CITY_AR = {
    'london': 'لندن', 'manchester': 'مانشستر', 'liverpool': 'ليفربول', 'birmingham': 'برمنغهام',
    'newcastle-upon-tyne': 'نيوكاسل', 'hull': 'هال', 'coventry': 'كوفنتري', 'ipswich': 'إبسويتش',
    'leicester': 'ليستر', 'southampton': 'ساوثهامبتون', 'portsmouth': 'بورتسموث', 'norwich': 'نورتش',
    'nottingham': 'نوتنغهام', 'derby': 'ديربي', 'middlesbrough': 'ميدلزبره', 'preston': 'بريستون',
    'blackburn': 'بلاكبيرن', 'burnley': 'بيرنلي', 'sheffield': 'شيفيلد', 'leeds': 'ليدز',
    'watford': 'واتفورد', 'luton': 'لوتون', 'stoke-on-trent': 'ستوك أون ترنت', 'wolverhampton': 'وولفرهامبتون',
    'west bromwich': 'وست بروميتش', 'swansea': 'سوانزي', 'cardiff': 'كارديف', 'bristol': 'بريستول',
    'glasgow': 'غلاسكو', 'edinburgh': 'إدنبرة', 'lisbon': 'لشبونة', 'porto': 'بورتو', 'braga': 'براغا',
    'barcelos': 'بارسيلوس', 'funchal': 'فونشال', 'ponta delgada': 'بونتا ديلغادا', 'vila do conde': 'فيلا دو كوندي',
    'vila nova de famalicão': 'فاماليكاو', 'rio maior': 'ريو مايور', 'jeddah': 'جدة', 'riyadh': 'الرياض',
    'trabzon': 'طرابزون', 'istanbul': 'إسطنبول', 'bilbao': 'بلباو', 'madrid': 'مدريد', 'barcelona': 'برشلونة',
    'milano': 'ميلانو', 'genova': 'جنوة', 'cremona': 'كريمونا', 'bolzano': 'بولزانو', 'mantova': 'مانتوفا',
    'arezzo': 'أريتزو', 'catanzaro': 'كاتانزارو', 'chiavari': 'كيافاري', 'avellino': 'أفيلينو',
    'cesena': 'تشيزينا', 'modena': 'مودينا', 'brugge': 'بروج', 'brussels': 'بروكسل', 'ghent': 'غنت',
    'genk': 'غينك', 'mechelen': 'مكلين', 'kortrijk': 'كورتريك', 'leuven': 'لوفين', 'liege': 'لييج',
    'la louvière': 'لا لوفيير', 'piraeus': 'بيرايوس', 'athens': 'أثينا'
  };
  function venueAr2(venue, city) {
    var v = String(venue == null ? '' : venue).trim();
    if (v && /[\u0621-\u064A]/.test(v)) return v;            /* عربي أصلاً (فيل جول) */
    var k = v.toLowerCase();
    if (STADIUM_AR[k]) return STADIUM_AR[k];
    var c = String(city == null ? '' : city).trim().toLowerCase();
    if (c && CITY_AR[c]) return CITY_AR[c];
    return '';                                               /* مفيش ترجمة = مانعرضش إنجليزي */
  }

  function scoreText(m) { return m.state === 'pre' ? '—' : (m.hs == null ? 0 : m.hs) + ' - ' + (m.as == null ? 0 : m.as); }


  /* بادج بحروف الفريق لما الشعار مش متاح — بدل أي دايرة فاضية أو صورة مكسورة */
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
  function badge(cls, name) {
    return '<span class="' + cls + '--ph" dir="auto">' + esc(initials(name)) + '</span>';
  }

  /* شعار الفريق من نفس مصدر البيانات (ESPN) */
  function espnLogo(team) {
    if (!team) return '';
    if (team.logo) return team.logo;
    if (team.logos && team.logos[0] && team.logos[0].href) return team.logos[0].href;
    return team.id ? 'https://a.espncdn.com/i/teamlogos/soccer/500/' + team.id + '.png' : '';
  }

  function logoImg(src, name) {
    if (!src) return badge('tlogo', name);
    var remote = src;
    src = localLogo(src);
    return '<img class="tlogo" data-nm="' + esc(String(name == null ? '' : name)) + '" data-remote="' + esc(remote) + '" src="' + esc(src) + '" alt="" width="26" height="26" loading="lazy">';
  }

  /* أي شعار يفشل تحميله يتحول بادج بحروف الفريق بدل أيقونة صورة مكسورة */
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'IMG') return;
    var cls = t.className || '', base = '', nm = t.getAttribute('data-nm') || '', ph;
    if (cls.indexOf('tlogo') > -1) base = 'tlogo';
    else if (cls.indexOf('lvc__lg') > -1) base = 'lvc__lg';
    if (!base) return;
    ph = document.createElement('span');
    ph.className = base + ' ' + base + '--ph';
    ph.setAttribute('dir', 'auto');
    ph.textContent = initials(nm);
    if (t.parentNode) t.parentNode.replaceChild(ph, t);
  }, true);

  /* كارت الماتش: شعار واسم كل فريق، وهدف كل فريق جنبه هو (مش سلسلة واحدة في النص
     عشان محدش يقراها بالعكس)، وفي النص وقت الماتش أو «مباشر» أو «انتهت». */
  function mtCard(o) {
    var state = o.state || 'pre';
    /* نفس كارت الرئيسية بالحرف (نفس المكوّن والأزرار والألوان) */
    if (window.EZLS && window.EZLS.card) {
      var lk = '';
      if (o.id) {
        lk = o.fg ? ('match.html?fg=' + encodeURIComponent(o.id))
                  : ('match.html?id=' + encodeURIComponent(o.id) + '&l=' + encodeURIComponent(o.league || ''));
      }
      return window.EZLS.card({
        id: o.id || '', state: state, home: o.home || '', away: o.away || '',
        hs: o.hs == null ? '' : String(o.hs), as: o.as == null ? '' : String(o.as),
        clock: o.clock || '', time: o.time || '', kickoff: o.kickoff || '',
        date: o.date || '', venue: o.venue || '',
        homeLogo: logoOf(o.home) || o.hLogo, awayLogo: logoOf(o.away) || o.aLogo,
        comp: o.league || '', link: lk
      });
    }
    var cls = state === 'in' ? ' is-live' : (state === 'post' ? ' is-done' : ' is-pre');
    var center = state === 'in'
      ? '<span class="mt__st mt__st--live"><i></i>مباشر' + (o.clock ? ' ' + o.clock : '') + '</span>'
      : (state === 'post' ? '<span class="mt__st">انتهت</span>'
        : '<b class="mt__time">' + (o.time || '—') + '</b>');
    var hSc = (state === 'pre' || o.hs == null || o.hs === '') ? '' : '<b class="mt__sc">' + o.hs + '</b>';
    var aSc = (state === 'pre' || o.as == null || o.as === '') ? '' : '<b class="mt__sc">' + o.as + '</b>';
    var meta = [o.date, arText(o.round), arText(o.venue)].filter(Boolean).join(' · ');
    /* القناة الناقلة: بتظهر بس لو متأكدين منها، وإلا «لسه متحددتش» — ممنوع التخمين */
    var chan = (o.channel && String(o.channel).trim()) ? String(o.channel).trim() : 'لسه متحددتش';
    meta = (meta ? meta + ' · ' : '') + 'القناة: ' + chan;
    var hL = logoOf(o.home) || o.hLogo, aL = logoOf(o.away) || o.aLogo;
    var open = '';
    if (o.id) {
      open = o.fg
        ? ' href="match.html?fg=' + encodeURIComponent(o.id) + '"'
        : ' href="match.html?id=' + encodeURIComponent(o.id) + '&l=' + encodeURIComponent(o.league || '') + '"';
    }
    var tag = open ? 'a' : 'div';
    var fav = (window.EZFollow && o.id)
      ? window.EZFollow.chip({ id: o.id, state: state, home: o.home, away: o.away, date: o.kickoff || '', comp: o.league || '', homeLogo: hL, awayLogo: aL })
      : '';
    var hBtn = (window.EZFollow && window.EZFollow.teamChip) ? window.EZFollow.teamChip(o.home) : '';
    var aBtn = (window.EZFollow && window.EZFollow.teamChip) ? window.EZFollow.teamChip(o.away) : '';
    return '<' + tag + ' class="mt' + cls + '" data-kickoff="' + esc(String(o.kickoff || '')) + '"' + open + '>' +
      '<div class="mt__r">' +
        '<div class="mt__s mt__s--h"><span class="tcell"><span class="tname">' + o.home + '</span>' + logoImg(hL, o.home) + '</span>' + hSc + hBtn + '</div>' +
        '<div class="mt__m">' + center + fav + '</div>' +
        '<div class="mt__s mt__s--a">' + aSc + '<span class="tcell">' + logoImg(aL) + '<span class="tname">' + o.away + '</span></span>' + aBtn + '</div>' +
      '</div>' +
      (meta ? '<div class="mt__meta">' + meta + '</div>' : '') +
    '</' + tag + '>';
  }

  /* إزالة تكرار الماتشات بين المصدرين (ESPN وفيل جول) — نفس الماتش بأسماء عربي مختلفة */
  function normAr(s) {
    return String(s || '').replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '')
      .replace(/[أإآا]/g, 'ا').replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064A]/g, '');
  }
  function lettersOf(s) {
    var m = {}, out = [];
    normAr(s).split('').forEach(function (c) { if (!m[c]) { m[c] = 1; out.push(c); } });
    return out;
  }
  function simTeam(a, b) {
    var A = lettersOf(a), B = lettersOf(b);
    if (!A.length || !B.length) return false;
    var inter = A.filter(function (c) { return B.indexOf(c) > -1; }).length;
    return inter / Math.min(A.length, B.length) >= 0.7;
  }
  /* مطابقة اسم فريق صارمة — للتكرار بين المصادر.
     التشابه الحرفي كان بيبلع ماتشات: «الأهلي/الرجاء البيضاوي» اتشالوا كتكرار
     لـ«ريال باماكو/بلاك بولز» لأن الحروف متشابهة. */
  function normTeam(x) {
    return String(x || '').replace(/[\u0640\u064b-\u0652]/g, '').replace(/[أإآا]/g, 'ا')
      .replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().replace(/^ال/, '');
  }
  function sameNameStrict(a, b) {
    var A = normTeam(a), B = normTeam(b);
    return !!A && A === B;
  }
  function dayOf(m) { return String(m.kickoff || m.date || '').slice(0, 10); }
  /* تكرار بين المصادر: نفس اليوم + نفس وقت البداية + أسماء الفريقين متطابقة أو
     متشابهة جدًا (نقل حروف مختلف زي «كولومب سبور» و«كولمبي سبورتيف»).
     التشابه لازم يكون عالي (0.85) عشان مايبلعش ماتشات مختلفة في نفس الوقت. */
  /* نفس الماتش من مصدرين مختلفين: نفس اليوم + نفس وقت البداية بتوقيت القاهرة
     + فريق واحد على الأقل بنفس الاسم بالظبط. كده بنمسك اختلاف نقل الحروف
     (كولومب سبور / كولمبي سبورتيف) من غير ما نبلع ماتشات مختلفة. */
  function hhmm(m) {
    var d = new Date(m.kickoff || m.date || '');
    if (!isFinite(d.getTime())) return '';
    try {
      return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' });
    } catch (e) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  }
  /* الوقت بتوقيت القاهرة — المصدرين بيكتبوا المناطق بشكل مختلف (Z و+02:00) */
  function dedupe(list) {
    var seen = [];
    return list.filter(function (m) {
      for (var i = 0; i < seen.length; i++) {
        var s = seen[i];
        if (s.day !== dayOf(m)) continue;
        var sameTime = !!s.hh && s.hh === hhmm(m);
        var bothNames = (sameNameStrict(s.home, m.home) && sameNameStrict(s.away, m.away)) ||
                        (sameNameStrict(s.home, m.away) && sameNameStrict(s.away, m.home));
        var oneName = sameNameStrict(s.home, m.home) || sameNameStrict(s.away, m.away) ||
                      sameNameStrict(s.home, m.away) || sameNameStrict(s.away, m.home);
        if (bothNames || (sameTime && oneName)) return false;
      }
      seen.push({ day: dayOf(m), hh: hhmm(m), home: m.home, away: m.away });
      return true;
    });
  }

  function matchRow(m) {
    return mtCard({
      home: m.home, away: m.away, hLogo: m.hLogo, aLogo: m.aLogo,
      state: m.state, hs: m.hs, as: m.as, time: timeAr(m.kickoff), clock: m.clock,
      round: m.round, venue: venueAr2(m.venue, m.city), kickoff: m.kickoff || m.date || '',
      date: m.showDate ? (m.dateAr || dateAr(m.kickoff || m.date)) : '',
      fg: m.fg, id: m.id, league: m.league
    });
  }

  /* البطولات اللي بنعرضها في تابات الماتشات (الدوريات الكبيرة والبطولات القارية) */
  var KEEP_ORDERS = { 1: 1, 2: 1, 3: 1, 5: 1, 6: 1, 7: 1, 10: 1, 15: 1, 16: 1, 20: 1, 30: 1, 31: 1, 40: 1, 41: 1, 50: 1, 51: 1, 61: 1, 62: 1, 70: 1, 73: 1 };
  /* تاب «انتهت»: الدوري المصري والبطولات الأفريقية بس — الأحدث الأول */
  var FINISHED_ORDERS = { 5: 1, 6: 1, 7: 1, 73: 1, 74: 1, 75: 1 };
  function keepComp(m) { return !!KEEP_ORDERS[m.order]; }

  /* عدّ الماتشات بالعربي الصح */
  function matchCount(n) {
    if (n === 1) return 'ماتش واحد';
    if (n === 2) return 'ماتشين';
    if (n >= 3 && n <= 10) return n + ' ماتشات';
    return n + ' ماتش';
  }

  /* مصدر تاني (FilGoal) لماتشات أفريقيا والدوري المصري — ESPN ناقصها ماتشات أندية مصرية.
     caf.json بيتولّد من fetch_filgoal.py وبيتحدّث مع تحديثات الموقع. */
  var fgCache = null, fgAt = 0;
  function filgoalAll() {
    if (fgCache && Date.now() - fgAt < 600000) return Promise.resolve(fgCache);
    return get('caf.json?t=' + Math.floor(Date.now() / 300000)).then(function (j) {
      fgCache = (j && j.matches) || [];
      fgAt = Date.now();
      return fgCache;
    });
  }
  function fgMatch(f) {
    var st = f.status === 'post' ? 'post' : (f.status === 'in' ? 'in' : 'pre');
    return {
      league: f.comp || 'ماتشات أفريقيا', order: f.order || 6,
      home: f.home || '', away: f.away || '',
      hLogo: logoOf(f.home) || f.homeLogo || '', aLogo: logoOf(f.away) || f.awayLogo || '',
      hs: f.hs, as: f.as, state: st,
      clock: '',   /* فيل جول بيبعت دقيقة الشوط الحالي مش دقيقة الماتش — بنسيب الدقيقة من ESPN بس */
      kickoff: f.date, venue: f.venue || '', round: f.round || '',
      dateAr: dateAr(f.date), id: f.id || '', fg: true
    };
  }
  function fgForDay(list, date) {
    return (list || []).filter(function (f) {
      return String(f.date || '').slice(0, 10).replace(/-/g, '') === date;
    }).map(fgMatch);
  }

  function normName(v) {
    return String(v == null ? '' : v).replace(/[\u0640\u064b-\u0652]/g, '').replace(/^ال/, '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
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

  function sameTeam(a, b) {
    var x = normName(a), y = normName(b);
    if (!x || !y) return false;
    return x === y || x.indexOf(y) > -1 || y.indexOf(x) > -1;
  }

  /* ESPN عندها بطولات أفريقيا تحت مسار خاص بيها (مش ظاهرة في /all) — بنجيبها لوحدها
     عشان تشمل ماتشات الأندية المصرية وبتدي صفحة ماتش فيها التشكيل */
  var CAF_SLUGS = ['caf.champions', 'caf.confed'];
  function fetchCafDay(date) {
    return Promise.all(CAF_SLUGS.map(function (sl) {
      return get('https://site.api.espn.com/apis/site/v2/sports/soccer/' + sl + '/scoreboard?dates=' + date);
    })).then(function (js) {
      var out = [];
      js.forEach(function (j) {
        ((j && j.events) || []).forEach(function (ev) {
          var m = fbMatch(ev);
          if (m) out.push(m);
        });
      });
      return out;
    });
  }

  function fetchDay(date) {
    var key = 'ezfb:day:' + date;
    var url = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=' + date;
    function attempt(left) {
      return get(url).then(function (j) {
        if (!j && left > 0) {
          return new Promise(function (res) { setTimeout(res, 1200); }).then(function () { return attempt(left - 1); });
        }
        if (!j) {
          var c = lsGet(key);
          if (c && c.list) return { list: c.list, stale: true, at: c.ts || 0 };
          return { list: [], stale: false, at: 0, failed: true };
        }
        var out = [];
        ((j.events) || []).forEach(function (ev) { var m = fbMatch(ev); if (m) out.push(m); });
        lsSet(key, { ts: Date.now(), list: out });
        return { list: out, stale: false, at: Date.now() };
      });
    }
    return Promise.all([attempt(1), filgoalAll(), fetchCafDay(date)]).then(function (r) {
      var res = r[0] || { list: [] };
      var day = fgForDay(r[1], date);
      var caf = r[2] || [];
      var base = (res.list || []).filter(function (m) { return m.order !== 6 && m.order !== 7; });
      var merged = base.concat(caf);
      if (day.length) {
        // نفس الماتش بيتعرف عليه بالوقت (الأسماء مختلفة بين المصدرين: عربي/إنجليزي).
        // لو ESPN عندها الماتش، بناخد نسختها (فيها صفحة ماتش وتشكيل) ونلبّسها الأسماء والشعارات العربية من فيل جول.
        day.forEach(function (f) {
          var hit = null;
          caf.forEach(function (x) {
            if (hit) return;
            /* الدمج بأسماء الفريقين (عربي/عربي بعد التعريب) — التوقيت لوحده كان بيلخبط
               ماتشات بتبدأ في نفس الوقت مع بعض */
            if (sameTeam(x.home, f.home) && sameTeam(x.away, f.away)) hit = x;
            else if (sameTeam(x.home, f.away) && sameTeam(x.away, f.home)) hit = x;
          });
          if (hit) {
            hit.home = f.home; hit.away = f.away;
            /* الشعارات: f هنا كائن fgMatch اللي بيحمل hLogo/aLogo (مش homeLogo) */
            hit.hLogo = f.hLogo || hit.hLogo; hit.aLogo = f.aLogo || hit.aLogo;
            hit.league = f.league || hit.league;
            if (!hit.id && f.id) hit.id = f.id;
          } else {
            merged.push(f);
          }
        });
        res.fgUsed = true;
      }
      /* أي ماتش من غير شعار: بندوّر على شعاره بالاسم في بيانات فيل جول */
      var logoMap = {};
      (r[1] || []).forEach(function (f) {
        if (f.homeLogo) logoMap[normName(f.home)] = f.homeLogo;
        if (f.awayLogo) logoMap[normName(f.away)] = f.awayLogo;
      });
      merged.forEach(function (m) {
        if (!m.hLogo) m.hLogo = logoMap[normName(m.home)] || '';
        if (!m.aLogo) m.aLogo = logoMap[normName(m.away)] || '';
      });
      res.list = merged;
      return res;
    });
  }

  function stampNow(hasLive, res) {
    var d = new Date();
    var t = '';
    try { t = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' }).replace(/\u200f/g, ''); }
    catch (e) { t = pad(d.getHours()) + ':' + pad(d.getMinutes()); }
    var el = $('#sb-stamp');
    if (!el) return;
    if (res && res.stale) {
      el.textContent = 'تعذّر تحديث النتايج من المصدر — بنعرض آخر نسخة محفوظة' + (res.at ? ' (' + clockOf(res.at) + ')' : '');
      return;
    }
    el.textContent = 'آخر تحديث ' + t + ' بتوقيت القاهرة — بيتحدّث لوحده' + (hasLive ? ' كل 45 ثانية' : '');
  }

  /* توحيد أسماء البطولات: نفس البطولة بتهيج من المصدر بأسماء مختلفة (أ/إ، دوري/بطولة) فكانت بتتقسم لقسمين */
  var LEAGUE_ALIAS = [
    [/أبطال\s*[أإ]فريقيا|دوري\s*أبطال\s*[أإ]فريقيا|champions/i, 'دوري أبطال أفريقيا'],
    [/الكونفدرالي|confed/i, 'كأس الكونفدرالية الأفريقية'],
    [/الدوري\s*المصري|egyptian\s*premier/i, 'الدوري المصري']
  ];
  function canonLeague(name) {
    var s = String(name || '').replace(/[\u0640\u200e\u200f]/g, ' ').replace(/\s+/g, ' ').trim();
    for (var i = 0; i < LEAGUE_ALIAS.length; i++) { if (LEAGUE_ALIAS[i][0].test(s)) return LEAGUE_ALIAS[i][1]; }
    return s || 'ماتشات أفريقيا';
  }

  /* بلوكات حسب الدوري — كل دوري في بلوك لوحده، ومرتب جوه البلوك بوقت الماتش */
  function groupHtml(matches, dir) {
    var groups = {};
    matches.forEach(function (m) {
      var k = canonLeague(m.league);
      m = Object.assign({}, m, { league: k });
      (groups[k] = groups[k] || { order: m.order, list: [] }).list.push(m);
    });
    var rank = { in: 0, pre: 1, post: 2 };
    return Object.keys(groups).sort(function (a, b) {
      /* في «انتهت» الأحدث الأول، وفي «القادمة» الأقرب وقتًا الأول — مش بترتيب البطولة */
      var ka = groups[a].list.map(function (m) { var t = +new Date(m.kickoff); return isFinite(t) ? t : null; }).filter(function (t) { return t != null; });
      var kb = groups[b].list.map(function (m) { var t = +new Date(m.kickoff); return isFinite(t) ? t : null; }).filter(function (t) { return t != null; });
      if (dir === -1) {
        var ta = ka.length ? Math.max.apply(null, ka) : 0, tb = kb.length ? Math.max.apply(null, kb) : 0;
        if (ta !== tb) return tb - ta;
      } else if (dir === 1) {
        var ua = ka.length ? Math.min.apply(null, ka) : Infinity, ub = kb.length ? Math.min.apply(null, kb) : Infinity;
        if (ua !== ub) return ua - ub;
      }
      return groups[a].order - groups[b].order;
    }).map(function (n) {
      var g = groups[n];
      var ordered = g.list.slice().sort(function (a, b) {
        var ra = rank[a.state] == null ? 3 : rank[a.state], rb = rank[b.state] == null ? 3 : rank[b.state];
        if (ra !== rb) return ra - rb;
        var ta2 = +new Date(a.kickoff), tb2 = +new Date(b.kickoff);
        if (!isFinite(ta2)) ta2 = Infinity;
        if (!isFinite(tb2)) tb2 = Infinity;
        if (ta2 === tb2) return 0;
        return (ta2 < tb2 ? -1 : 1) * (dir || 1);
      });
      return '<div class="sb-league"><div class="sb-league__h">' + n + '<span>' + matchCount(g.list.length) +
        '</span></div>' + ordered.map(matchRow).join('') + '</div>';
    }).join('');
  }

  /* كروت المباشر: كارت لكل ماتش شغال — شعار فوق اسم كل فريق، النتيجة، الدقيقة، والبطولة.
     الضغط على الكارت بيفتح صفحة تفاصيل الماتش. */
  /* البطولات المسموح ظهورها في شريط «مباشر الآن» — غير كده مايتعرضش
     (كانت كأس فرنسا والدوري التركي وفرق بأسماء مترجمة آليًا بتظهر) */
  var RIBBON_COMPS = ['الدوري المصري', 'دوري أبطال أفريقيا', 'دوري أبطال إفريقيا', 'كأس الكونفدرالية',
    'الدوري الإنجليزي', 'الدوري الإسباني', 'الدوري الإيطالي', 'الدوري الألماني', 'دوري أبطال أوروبا'];
  function ribbonOk(m) {
    if (!m) return false;
    var c = String(m.comp || m.league || '');
    if (RIBBON_COMPS.indexOf(c) < 0) return false;
    /* اسم فيه حروف لاتينية أو أرقام = ترجمة آلية ناقصة، مايتعرضش */
    if (/[A-Za-z0-9]/.test(String(m.home || '') + String(m.away || ''))) return false;
    return true;
  }

  function liveRibbon(matches) {
    /* الشريط المباشر تابع لتاب «النهاردة» بس — أي تاب تاني مايشوفهوش أبدًا */
    if (fb.view !== 'today') {
      var rb = $('#sb-live');
      if (rb) { rb.hidden = true; rb.style.display = 'none'; rb.innerHTML = ''; }
      return false;
    }
    var live = matches.filter(function (m) { return m.state === 'in' && ribbonOk(m); });
    var ribbon = $('#sb-live');
    if (!ribbon) return false;
    if (!live.length) { ribbon.hidden = true; ribbon.innerHTML = ''; return false; }
    var cards = live.map(function (m) {
      var hL = logoOf(m.home) || m.hLogo, aL = logoOf(m.away) || m.aLogo;
      var href = m.fg
        ? 'match.html?fg=' + encodeURIComponent(m.id || '')
        : ('match.html?id=' + encodeURIComponent(m.id || '') + '&l=' + encodeURIComponent(m.league || ''));
      /* نفس كارت الرئيسية بالحرف */
      if (window.EZLS && window.EZLS.card) {
        return window.EZLS.card({
          id: m.id || '', state: 'in', home: m.home || '', away: m.away || '',
          hs: m.hs == null ? '' : String(m.hs), as: m.as == null ? '' : String(m.as),
          clock: m.clock || '', time: '', kickoff: m.kickoff || '',
          homeLogo: hL, awayLogo: aL, comp: m.league || '', link: href
        });
      }
      var hs = (m.hs == null ? 0 : m.hs), as = (m.as == null ? 0 : m.as);
      var favL = (window.EZFollow && m.id)
        ? window.EZFollow.chip({ id: m.id, home: m.home, away: m.away, date: m.kickoff || '', comp: m.league || '', homeLogo: hL, awayLogo: aL })
        : '';
      return '<a class="lvc" href="' + href + '">' +
        '<div class="lvc__hd"><span class="lvc__comp">' + (m.league || '') + '</span>' +
          '<span class="lvc__min"><i></i>' + (m.clock ? 'د ' + m.clock : 'مباشر') + '</span></div>' +
        '<div class="lvc__bd">' +
          '<div class="lvc__t">' + lvcLogo(hL, m.home) + '<span class="lvc__nm" dir="auto">' + m.home + '</span></div>' +
          '<div class="lvc__sc"><b dir="ltr">' + hs + '</b><span class="lvc__sep">:</span><b dir="ltr">' + as + '</b></div>' +
          '<div class="lvc__t">' + lvcLogo(aL, m.away) + '<span class="lvc__nm" dir="auto">' + m.away + '</span></div>' +
        '</div>' + favL +
      '</a>';
    }).join('');
    ribbon.hidden = false;
    ribbon.style.display = '';
    ribbon.innerHTML = '<div class="sbr__t">مباشر الآن</div><div class="sbr__list">' + cards + '</div>';
    return true;
  }

  function lvcLogo(src, name) {
    if (!src) return badge('lvc__lg', name);
    return '<img class="lvc__lg" data-nm="' + esc(String(name == null ? '' : name)) + '" src="' + src + '" alt="" width="34" height="34" loading="lazy">';
  }

  /* كل تاب بيوري حالته: النهاردة = كل ماتشات النهاردة (مباشر + لسه جاي + خلص)،
     انتهت=خلصت، القادمة=لسه مابدأتش */
  function viewFilter(list, v) {
    if (v === 'done') return list.filter(function (m) { return m.state === 'post'; });
    if (v === 'upcoming') return list.filter(function (m) { return m.state === 'pre'; });
    return list.slice();
  }

  function renderToday(res) {
    res = res || { list: [] };
    var todayKey = cairoToday();
    var matches = dedupe((res.list || []).filter(function (m) {
      if (!keepComp(m)) return false;
      /* النهاردة = يوم النهاردة بتوقيت القاهرة بس */
      return !m.kickoff || dayKeyCairo(m.kickoff) === todayKey;
    }));
    fb.todayAll = matches;
    fbTabs();
    var hasLive = liveRibbon(matches);
    var shown = viewFilter(matches, fb.view);
    var board = $('#sb-board');
    if (!shown.length) {
      board.innerHTML = '<div class="sb-empty">' + (res.failed
        ? 'تعذّر تحديث النتايج دلوقتي، ومفيش نسخة محفوظة على الجهاز. جرّب تحديث الصفحة.'
        : (fb.view === 'today'
            ? 'مفيش ماتشات النهاردة في البطولات اللي بنتابعها.'
            : 'مفيش ماتشات في الحالة دي النهاردة.')) + '</div>';
    } else {
      board.innerHTML = groupHtml(shown, 1) + (res.stale
        ? '<div class="sb-note">تعذّر تحديث النتايج — بنعرض آخر نسخة محفوظة' + (res.at ? ' (' + clockOf(res.at) + ')' : '') + '</div>'
        : '');
    }
    board.setAttribute('data-loaded', '1');
    clearLoad('today');
    stampNow(hasLive, res);
    if (fb.timer) clearTimeout(fb.timer);
    fb.timer = setTimeout(function () { if (!document.hidden && fb.view === 'today') fbRefresh(); }, hasLive ? 45000 : 300000);
  }

  function fbRefresh() {
    var board = $('#sb-board');
    if (!fb.loadedOnce) {
      armLoad(board, 'today', function () {
        var c = lsGet('ezfb:day:' + cairoToday());
        if (c && c.list && c.list.length) {
          board.innerHTML = groupHtml(c.list.filter(keepComp), 1) +
            '<div class="sb-note">تعذّر تحديث النتايج — بنعرض آخر نسخة محفوظة (' + clockOf(c.ts) + ')</div>';
          stampNow(false, { stale: true, at: c.ts });
        } else {
          board.innerHTML = '<div class="sb-empty">تعذّر تحديث النتايج دلوقتي. جرّب تحديث الصفحة.</div>';
          stampNow(false, {});
        }
        board.setAttribute('data-loaded', '1');
      });
    }
    fetchDay(cairoToday()).then(function (r) { fb.loadedOnce = true; renderToday(r); });
  }

  /* ---------- تاب ٢: الماتشات القادمة ---------- */
  function loadUpcoming(force) {
    var box = $('#sb-upcoming');
    if (!box) return;
    if (box.getAttribute('data-loaded') === '1' && !force) return;
    box.innerHTML = '<div class="sb-empty">بنحمّل الماتشات القادمة…</div>';
    armLoad(box, 'up', function () {
      box.innerHTML = '<div class="sb-empty">تعذّر تحديث الماتشات القادمة دلوقتي' +
        (newestCache() ? ' — آخر نسخة محفوظة (' + clockOf(newestCache()) + ')' : '') + '. جرّب تحديث الصفحة.</div>';
      box.setAttribute('data-loaded', '1');
    });
    var days = [];
    /* أسبوع قدام — عشان ماتشات الدوري المصري بتتعلن قبلها بأيام */
    for (var i = 0; i <= 7; i++) days.push(shiftDate(cairoToday(), i));
    Promise.all(days.map(fetchDay)).then(function (all) {
      var now = Date.now(), list = [], stale = false, at = 0;
      all.forEach(function (r) {
        if (r.stale) { stale = true; at = Math.max(at, r.at || 0); }
        (r.list || []).forEach(function (m) {
          if (m.state !== 'pre' || !keepComp(m)) return;
          if (!m.kickoff || new Date(m.kickoff).getTime() < now - 15 * 60000) return;
          /* «القادمة» = من بكرة وطالع. ماتشات النهاردة مكانها تاب النهاردة. */
          if (dayKeyCairo(m.kickoff) <= cairoToday()) return;
          m.showDate = true;
          list.push(m);
        });
      });
      list = dedupe(list);
      list.sort(function (a, b) {
        var ta = +new Date(a.kickoff), tb = +new Date(b.kickoff);
        if (!isFinite(ta)) ta = Infinity;
        if (!isFinite(tb)) tb = Infinity;
        return ta - tb;
      });
      box.innerHTML = list.length
        ? ('<div class="sb-flat">' + list.map(matchRow).join('') + '</div>') +
          '<div class="sb-note">المواعيد بتوقيت القاهرة — من إي إس بي إن</div>' +
          (stale ? '<div class="sb-note">بعض الماتشات من آخر نسخة محفوظة' + (at ? ' (' + clockOf(at) + ')' : '') + '</div>' : '')
        : '<div class="sb-empty">' + (all.every(function (r) { return r.failed; })
          ? 'تعذّر تحديث الماتشات القادمة دلوقتي. جرّب تحديث الصفحة.'
          : 'مفيش ماتشات قادمة مسجلة دلوقتي في البطولات اللي بنتابعها.') + '</div>';
      box.setAttribute('data-loaded', '1');
      clearLoad('up');
    }).catch(function () {
      box.innerHTML = '<div class="sb-empty">تعذّر تحميل الماتشات القادمة. جرّب تحديث الصفحة.</div>';
      box.setAttribute('data-loaded', '1');
      clearLoad('up');
    });
  }

  /* ---------- تاب ٣: ماتشات انتهت (النتيجة النهائية بس) ---------- */
  function loadFinished(force) {
    var box = $('#fb-finished');
    if (!box) return;
    if (box.getAttribute('data-loaded') === '1' && !force) return;
    box.innerHTML = '<div class="sb-empty">بنحمّل النتايج…</div>';
    armLoad(box, 'done', function () {
      box.innerHTML = '<div class="sb-empty">تعذّر تحديث النتايج دلوقتي' +
        (newestCache() ? ' — آخر نسخة محفوظة (' + clockOf(newestCache()) + ')' : '') + '. جرّب تحديث الصفحة.</div>';
      box.setAttribute('data-loaded', '1');
    });
    var days = [];
    /* آخر 7 أيام: أي ماتش بيخلص بيظهر في القسم على طول */
    for (var i = 0; i <= 7; i++) days.push(shiftDate(cairoToday(), -i));
    Promise.all(days.map(fetchDay)).then(function (all) {
      var list = [], stale = false, at = 0;
      all.forEach(function (r) {
        if (r.stale) { stale = true; at = Math.max(at, r.at || 0); }
        (r.list || []).forEach(function (m) {
          if (m.state !== 'post' || !FINISHED_ORDERS[m.order]) return;
          /* «انتهت» = كل اللي خلص، حتى ماتشات النهاردة — الأحدث فوق */
          if (m.kickoff && dayKeyCairo(m.kickoff) > cairoToday()) return;
          // النتيجة النهائية بس: لو الأرقام مش موجودة الماتش مايظهرش
          if (m.hs == null || m.as == null || m.hs === '' || m.as === '') return;
          m.showDate = true;
          list.push(m);
        });
      });
      list = dedupe(list);
      list.sort(function (a, b) { return new Date(b.kickoff) - new Date(a.kickoff); });
      box.innerHTML = list.length
        ? ('<div class="sb-flat">' + list.map(matchRow).join('') + '</div>') +
          '<div class="sb-note">النتايج النهائية بتوقيت القاهرة — من إي إس بي إن</div>' +
          (stale ? '<div class="sb-note">بعض النتايج من آخر نسخة محفوظة' + (at ? ' (' + clockOf(at) + ')' : '') + '</div>' : '')
        : '<div class="sb-empty">' + (all.every(function (r) { return r.failed; })
          ? 'تعذّر تحديث النتايج دلوقتي. جرّب تحديث الصفحة.'
          : 'مفيش نتايج مسجلة في آخر 5 أيام في البطولات اللي بنتابعها.') + '</div>';
      box.setAttribute('data-loaded', '1');
      clearLoad('done');
    }).catch(function () {
      box.innerHTML = '<div class="sb-empty">تعذّر تحميل النتايج. جرّب تحديث الصفحة.</div>';
      box.setAttribute('data-loaded', '1');
      clearLoad('done');
    });
  }

  /* ---------- تابات الماتشات: النهاردة / القادمة / انتهت ---------- */
  function fbTabs() {
    var items = [{ k: 'today', t: 'النهاردة' }, { k: 'upcoming', t: 'القادمة' }, { k: 'done', t: 'انتهت' }, { k: 'follows', t: 'متابعة' }];
    var box = $('#sb-tabs');
    if (!box) return;
    /* ٤ تابات بس — الماتشات المباشرة بتظهر في تاب «النهاردة» تحت قسم «مباشر الآن» */
    box.innerHTML = items.map(function (x) {
      return '<button type="button" class="sb-tab' + (x.k === fb.view ? ' is-on' : '') + '" data-v="' + x.k + '">' + x.t + '</button>';
    }).join('');
    $$('.sb-tab', box).forEach(function (b) {
      b.addEventListener('click', function () { setView(b.getAttribute('data-v')); });
    });
  }

  function setView(v) {
    fb.view = v;
    fbTabs();
    var today = $('#sb-board'), up = $('#sb-upcoming'), done = $('#sb-finished');
    if (today) today.hidden = v !== 'today';
    if (up) up.hidden = v !== 'upcoming';
    if (done) done.hidden = v !== 'done';
    var ribbon = $('#sb-live');
    if (ribbon && v !== 'today') { ribbon.hidden = true; ribbon.style.display = 'none'; ribbon.innerHTML = ''; }
    /* تاب «متابعة»: بيخفي باقي أقسام كورة القدم ويوري متابعات الزائر بس */
    var wrap = $('#fb-matches'), myf = $('#my-follows');
    if (wrap) wrap.classList.toggle('is-follows', v === 'follows');
    if (myf) myf.hidden = v !== 'follows';
    if (v === 'follows' && window.EZMyFollows && window.EZMyFollows.render) window.EZMyFollows.render();
    if (v === 'today') {
      var ribbon2 = $('#sb-live');
      if (fb.todayAll) {
        var shown2 = viewFilter(fb.todayAll, 'today');
        var b2 = $('#sb-board');
        if (b2) {
          b2.innerHTML = shown2.length ? groupHtml(shown2, 1)
            : '<div class="sb-empty">مفيش ماتشات مباشرة دلوقتي. بص على تاب «انتهت» أو «القادمة».</div>';
        }
        liveRibbon(fb.todayAll);
      }
      if (fb.timer) clearTimeout(fb.timer);
      fbRefresh();
    }
    if (v === 'upcoming') loadUpcoming();
    if (v === 'done') loadFinished();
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
  var stTimer = null;
  var stCurrent = 'egy';

  /* شعارات أندية الدوري المصري — ملفات في الموقع، مصدرها في الجول (نفس اللي في build_site.py) */
  var LOGOS = {
    'أبو قير للأسمدة': 'logos/812.png', 'الأهلي': 'logos/1.png', 'الاتحاد السكندري': 'logos/13.png',
    'البنك الأهلي': 'logos/2188.png', 'الجونة': 'logos/617.png', 'الزمالك': 'logos/2.png',
    'الشرقية إنبي': 'logos/150.png', 'القناة': 'logos/12.png', 'المصري': 'logos/8.png',
    'المقاولون العرب': 'logos/11.png', 'بترول أسيوط': 'logos/610.png', 'بيراميدز': 'logos/1451.png',
    'زد': 'logos/1683.png', 'سموحة': 'logos/860.png', 'سيراميكا كليوباترا': 'logos/12723.png',
    'طلائع الجيش': 'logos/304.png', 'غزل المحلة': 'logos/7.png',
    'منتخب السويس بتروجيت': 'logos/653.png', 'مودرن سبورت': 'logos/12724.png',
    'وادي دجلة': 'logos/1016.png'
  };

  /* شعارات أندية أفريقيا — ملفات محلية من فيل جول/ESPN بدل بادج الحروف */
  Object.assign(LOGOS, {
    'أبو قير للأسمدة': 'logos/teams/fg-812.png', 'أسكو دو كارا': 'logos/teams/fg-835.png', 'أورلاندو بايرتس': 'logos/teams/fg-565.png',
    'أورلاندو بيراتس': 'logos/teams/espn-7085.png', 'اتحاد العاصمة': 'logos/teams/fg-1125.png', 'الأهلي': 'logos/teams/fg-1.png',
    'الأهلي طرابلس': 'logos/teams/fg-863.png', 'الإفريقي': 'logos/teams/fg-430.png', 'الاتحاد السكندري': 'logos/teams/fg-13.png',
    'البنك الأهلي': 'logos/teams/fg-2188.png', 'الترجي': 'logos/teams/fg-254.png', 'الترجي التونسي': 'logos/teams/espn-8377.png',
    'الجونة': 'logos/teams/fg-617.png', 'الجيش الملكي': 'logos/teams/fg-440.png', 'شباب بلوزداد': 'logos/teams/fg-941.png', 'الرجاء البيضاوي': 'logos/teams/fg-451.png',
    'الزمالك': 'logos/teams/fg-2.png', 'الشرقية إنبي': 'logos/teams/fg-150.png', 'الصفاقسي': 'logos/teams/fg-428.png',
    'القناة': 'logos/teams/fg-12.png', 'المصري': 'logos/teams/fg-8.png', 'المغرب الفاسي': 'logos/teams/fg-932.png',
    'المقاولون العرب': 'logos/teams/fg-11.png', 'الهلال': 'logos/teams/fg-458.png', 'بترو أتلتيكو': 'logos/teams/fg-566.png',
    'بترول أسيوط': 'logos/teams/fg-610.png', 'بريميرو دي أجوستو': 'logos/teams/fg-833.png', 'بلاك بولز': 'logos/teams/fg-13065.png',
    'بيراميدز': 'logos/teams/fg-1451.png', 'ديربان سيتي': 'logos/teams/fg-14348.png', 'ريال باماكو': 'logos/teams/fg-1430.png',
    'ريد أروز': 'logos/teams/fg-457.png', 'زد': 'logos/teams/fg-1683.png', 'سموحة': 'logos/teams/fg-860.png',
    'سيراميكا كليوباترا': 'logos/teams/fg-12723.png', 'سيمبا': 'logos/teams/fg-461.png', 'سينجيدا بلاك ستارز': 'logos/teams/fg-13428.png',
    'طلائع الجيش': 'logos/teams/fg-304.png', 'عزام': 'logos/teams/fg-1697.png', 'غزل المحلة': 'logos/teams/fg-7.png',
    'كولمبي سبورتيف': 'logos/teams/fg-13212.png', 'م.السـويس بتروجت': 'logos/teams/fg-653.png', 'مودرن سبورت': 'logos/teams/fg-12724.png',
    'مولودية الجزائر': 'logos/teams/fg-432.png', 'نهضة بركان': 'logos/teams/fg-1529.png', 'نواذيبو': 'logos/teams/fg-2286.png',
    'هوريا': 'logos/teams/fg-1337.png', 'وادي دجلة': 'logos/teams/fg-1016.png', 'ويلييتي سبورت': 'logos/teams/fg-14451.png',
    'يانج أفريكانز': 'logos/teams/fg-713.png'
  });

  try { window.EZLOGOS = LOGOS; } catch (e) {}
  var ASSET_ROOT = (document.body && document.body.getAttribute && document.body.getAttribute('data-root')) || '';
  /* شعار الفريق: مساواة دقيقة الأول، وبعدها مطابقة كلمة كاملة بس —
     (المطابقة بالجزء كانت بتخلي «البنك الأهلي» ياخد شعار «الأهلي») */
  function logoOf(name) {
    var n = String(name == null ? '' : name).replace(/\u0640/g, '').replace(/\s+/g, ' ').trim();
    if (LOGOS[n]) return ASSET_ROOT + LOGOS[n];
    var bare = function (x) { return String(x).replace(/\u0640/g, '').replace(/\s+/g, ' ').trim().replace(/^ال/, ''); };
    var nb = bare(n), best = '';
    for (var k in LOGOS) {
      if (!Object.prototype.hasOwnProperty.call(LOGOS, k)) continue;
      var kb = bare(k);
      if (!kb || !nb) continue;
      if (kb === nb) { best = LOGOS[k]; break; }
      if (kb.length >= 5) {
        var re = new RegExp('(^|\\s)' + kb.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s|$)');
        if (re.test(nb)) best = LOGOS[k];
      }
    }
    return best ? ASSET_ROOT + best : '';
  }

  function teamCell(name, lgUrl) {
    /* الشعار المحلي الأول، والرابط الخارجي (ESPN) احتياطي بس */
    var lg = logoOf(name) || lgUrl;
    var img = logoImg(lg, name);
    return '<span class="tcell">' + img + '<span class="tname">' + name + '</span></span>';
  }

  /* اسم الفريق: بشعاره لو عندنا شعاره، وبالنص لو فريق برّه الدوري المصري */
  function teamName(name) { return logoOf(name) ? teamCell(name) : name; }

  function tableHtml(rows) {
    if (!rows || !rows.length) return '<div class="sb-empty">مفيش بيانات ترتيب متاحة دلوقتي.</div>';
    var body = rows.map(function (r) {
      var gd = (r.gf == null || r.ga == null) ? '' : (r.gf - r.ga > 0 ? '+' : '') + (r.gf - r.ga);
      return '<tr><td class="st-rank"><span class="st-rk">' + r.rank + '</span></td><td class="st-team">' + teamCell(r.team, r.logo) + '</td>' +
        '<td>' + r.played + '</td><td class="st-hide">' + r.won + '</td><td class="st-hide">' + r.drawn + '</td>' +
        '<td class="st-hide">' + r.lost + '</td><td class="st-hide">' + r.gf + '</td><td class="st-hide">' + r.ga + '</td>' +
        '<td class="st-gd">' + gd + '</td><td class="st-pts">' + r.points + '</td></tr>';
    }).join('');
    return '<div class="st-card"><div class="st-card__head"><span class="st-card__t">جدول الترتيب</span>' +
      '<span class="st-card__hint">اسحب الجدول أفقيًا على الموبايل</span></div>' +
      '<div class="st-wrap"><table class="st"><thead><tr><th>#</th><th class="st-team">الفريق</th><th>لعب</th>' +
      '<th class="st-hide">فوز</th><th class="st-hide">تعادل</th><th class="st-hide">خسارة</th>' +
      '<th class="st-hide">له</th><th class="st-hide">عليه</th><th>+/-</th><th>نقاط</th></tr></thead><tbody>' +
      body + '</tbody></table></div></div>';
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
        var lg = (e.team.logos && e.team.logos[0] && e.team.logos[0].href) || '';
        return {
          logo: lg,
          rank: (s.rank != null ? s.rank : i + 1), team: teamAr(e.team.displayName || e.team.name),
          played: s.gamesPlayed, won: s.wins, drawn: s.ties, lost: s.losses,
          gf: s.pointsFor, ga: s.pointsAgainst, points: s.points
        };
      });
      rows.sort(function (a, b) { return a.rank - b.rank; });
      return rows;
    });
  }

  function showTable(id, force) {
    stCurrent = id;
    $$('#fb-leagues .hub__chip').forEach(function (c) { c.classList.toggle('is-on', c.getAttribute('data-id') === id); });
    var box = $('#fb-standings');
    if (id === 'egy') {
      // الجدول في الـHTML نسخة احتياطية، وبنقرأ egypt.json لايف كل مرة (بكسر كاش)
      get('egypt.json?t=' + Date.now()).then(function (d) {
        var rows = ((d && d.standings) || []);
        if (!rows.length) return;                      // نسيب الجدول المكتوب في الصفحة زي ما هو
        box.innerHTML = tableHtml(rows).replace('<span class="st-card__t">جدول الترتيب</span>',
          '<span class="st-card__t">جدول ترتيب الدوري المصري الممتاز</span>') + '<div class="sb-note">' + ((d && d.standings_source) || 'الدوري المصري') +
          (d && d.updated ? ' — آخر تحديث: ' + d.updated : '') + '</div>';
      });
      clearTimeout(stTimer);
      stTimer = setTimeout(function () { if (!document.hidden && !$('#fb-table').hidden) showTable('egy', true); }, 300000);
      return;
    }
    if (stCache[id] && !force) {
      box.innerHTML = tableHtml(stCache[id]) + '<div class="sb-note">المصدر: إي إس بي إن — بيتحدّث كل 5 دقايق</div>';
    } else {
      espnStandings(id).then(function (rows) {
        if (rows && rows.length) stCache[id] = rows;
        box.innerHTML = tableHtml(rows && rows.length ? rows : (stCache[id] || [])) +
          '<div class="sb-note">المصدر: إي إس بي إن — بيتحدّث كل 5 دقايق</div>';
      });
    }
    clearTimeout(stTimer);
    stTimer = setTimeout(function () { if (!document.hidden && !$('#fb-table').hidden) showTable(id, true); }, 300000);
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
      if (!box) return;
      var evs = (j && j.events) || [];
      if (!evs.length) { box.innerHTML = '<div class="sb-empty">مفيش ماتشات NBA في اليوم ده.</div>'; return; }
      box.innerHTML = evs.map(function (ev) {
        var c = ev.competitions[0], st = c.status || {}, ty = st.type || {};
        var h = null, a = null;
        (c.competitors || []).forEach(function (x) { if (x.homeAway === 'home') h = x; if (x.homeAway === 'away') a = x; });
        if (!h || !a) return '';
        var live = ty.state === 'in', post = ty.state === 'post';
        /* نتيجة صاحب الأرض الأول في DOM جوه حاوية rtl — فبتظهر على اليمين جنب فريقه */
        var score = ty.state === 'pre' ? '—'
          : ('<span class="sb-sh">' + h.score + '</span><i class="sb-sep">:</i><span class="sb-sa">' + a.score + '</span>');
        return '<div class="sb-row' + (live ? ' is-live' : (post ? ' is-done' : '')) + '">' +
          '<div class="sb-team sb-team--h">' + teamAr(h.team.displayName) + '</div>' +
          '<div class="sb-mid"><b dir="rtl">' + score + '</b>' +
          (live ? '<span class="sb-live"><i></i>' + (st.displayClock || 'مباشر') + '</span>'
                : (post ? '<span class="sb-ft">انتهت</span>' : '<span class="sb-time">' + timeAr(c.date || ev.date) + '</span>')) +
          '</div><div class="sb-team sb-team--a">' + teamAr(a.team.displayName) + '</div></div>' +
          ((c.venue && c.venue.fullName) ? '<div class="sb-meta">' + arText(c.venue.fullName) + '</div>' : '');
      }).join('');
    });
  }

  function nbaStandings() {
    get('https://site.api.espn.com/apis/v2/sports/basketball/nba/standings').then(function (d) {
      var box = $('#bk-standings');
      if (!box) return;
      if (!d || !d.children) { box.innerHTML = '<div class="sb-empty">مفيش ترتيب متاح دلوقتي.</div>'; return; }
      box.innerHTML = d.children.map(function (conf) {
        var rows = (conf.standings && conf.standings.entries || []).map(function (e, i) {
          var s = {}; (e.stats || []).forEach(function (x) { s[x.name] = x.value; });
          return { seed: s.playoffSeed || i + 1, team: teamAr(e.team.displayName), w: s.wins, l: s.losses, pct: s.winPercent };
        }).sort(function (a, b) { return a.seed - b.seed; });
        return '<div class="sb-league"><div class="sb-league__h">' + teamAr(conf.name || '') + '</div>' +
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
        if (want === 'basket') {
          bk.loaded = true; nbaMatches(); nbaStandings();
          clearTimeout(bk.timer);
          bk.timer = setTimeout(function tick() {
            if (document.hidden) { bk.timer = setTimeout(tick, 300000); return; }
            nbaMatches(); nbaStandings();
            bk.timer = setTimeout(tick, 300000);
          }, 300000);
        }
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
    tabs(); fbLeagues(); setView('today');
    Promise.all([filgoalAll(), get('egypt.json?t=' + Math.floor(Date.now() / 300000))]).then(function (r) {
      var list = r[0] || [], d = r[1];
      var box = $('#sb-egypt');
      if (!box) return;
      var eg = list.filter(function (f) {
        var all = String(f.comp || '') + ' ' + String(f.home || '') + ' ' + String(f.away || '');
        return f.order === 5 && all.indexOf('سيدات') === -1 && all.indexOf('ناشئين') === -1;
      });
      if (eg.length) {
        // الأقرب الأول: من النهاردة ورايح، ولو مفيش يبقى آخر النتايج
        var todayKey = cairoToday();
        var ahead = eg.filter(function (f) { return String(f.date || '').slice(0, 10).replace(/-/g, '') >= todayKey; });
        var use = ahead.length ? ahead : eg.slice(-8);
        eg = use.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(0, 12);
        var days = {};
        eg.forEach(function (f) { var k = String(f.date || '').slice(0, 10); (days[k] = days[k] || []).push(f); });
        box.innerHTML = Object.keys(days).sort().map(function (k) {
          var ms = days[k].slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
          return '<div class="sb-league"><div class="sb-league__h">الدوري المصري — ' + dateAr(ms[0].date) +
            '<span>' + matchCount(ms.length) + '</span></div>' +
            ms.map(function (f) {
              return mtCard({
                home: f.home, away: f.away, hLogo: f.homeLogo, aLogo: f.awayLogo,
                state: f.status, hs: f.hs, as: f.as,
                time: timeAr(f.date), clock: '',
                round: f.round || '', venue: venueAr2(f.venue, f.city)
              });
            }).join('') + '</div>';
        }).join('') + '<div class="sb-note">ماتشات الدوري المصري — من فيل جول</div>';
        return;
      }
      if (!d || !d.fixtures || !d.fixtures.length) { box.innerHTML = '<div class="sb-empty">مفيش ماتشات مصرية مسجلة دلوقتي.</div>'; return; }
      box.innerHTML = '<div class="sb-league"><div class="sb-league__h">الدوري المصري<span>' +
        matchCount(d.fixtures.length) + '</span></div>' +
        d.fixtures.map(function (f) {
          var live = f.status === 'live', done = f.status === 'done';
          var hs = (f.hs === 0 || f.hs) ? f.hs : null, as = (f.as === 0 || f.as) ? f.as : null;
          return mtCard({
            home: f.home || '', away: f.away || '',
            state: live ? 'in' : (done ? 'post' : 'pre'),
            hs: hs, as: as,
            time: f.time || '', clock: f.clock || '',
            round: f.round || '', venue: venueAr2(f.venue, f.city)
          });
        }).join('') + '</div><div class="sb-note">' + (d.note || '') + (d.updated ? ' — آخر تحديث: ' + d.updated : '') + '</div>';
    });
  }

  /* أدوات مشتركة تستخدمها صفحة تفاصيل الماتش (match.js) */
  window.EZSports = {
    teamAr: teamAr,
    logoOf: logoOf,
    timeAr: timeAr,
    dateAr: dateAr,
    compAr: function (note) { var i = compInfo(note); return i ? i.ar : ''; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
