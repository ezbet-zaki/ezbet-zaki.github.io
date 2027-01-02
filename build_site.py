import json, os, shutil, html, re, urllib.request, datetime, hashlib

ROOT = os.path.dirname(os.path.abspath(__file__))
# PREVIEW=1 بيبني نسخة معاينة في مجلد preview/ (noindex، مش في السايت ماب) عشان نجرّب قبل النشر
PREVIEW = os.environ.get('PREVIEW') == '1'
OUT = os.path.join(ROOT, 'preview') if PREVIEW else ROOT
if PREVIEW:
    os.makedirs(OUT, exist_ok=True)
# فحص اتجاه النتيجة — البناء بيقف لو رقم فريق اتعرض جنب الفريق التاني (check_scores.py)
import subprocess as _sp, sys as _sys
_ck = _sp.run([_sys.executable, os.path.join(ROOT, 'check_scores.py')], capture_output=True, text=True)
print((_ck.stdout or '').strip())
if _ck.returncode != 0:
    raise SystemExit('فحص اتجاه النتيجة فشل — البناء اتوقف:\n' + (_ck.stderr or _ck.stdout or '').strip())

FB = 'https://www.facebook.com/share/1Qpw6sFY4F/'
MSG = 'https://m.me/100076150025976'

_NEWS = os.path.join(ROOT, 'news.json')
try:
    _DATA = json.load(open(_NEWS, encoding='utf-8'))
    shutil.copy2(_NEWS, os.path.join(ROOT, 'news.backup.json'))
except Exception as _e:
    raise SystemExit('news.json فيه غلط ومش هينبني: %s\nالنسخة السليمة الأخيرة في news.backup.json' % _e)
# رموز بتطلع مربع فاضي في خطوط العنونة — بنستبدلها بنص سليم قبل أي توليد
_TXT_MAP = {'%': '\u066a', '|': '\u060c', '\u2013': '-', '\u2014': '-'}
_WORD_MAP = [('Open-Meteo', 'أوبن ميتيو'), ('RainViewer', 'رين فيوَر'), ('OpenStreetMap', 'أوبن ستريت ماب'),
             ('ESPN', 'إي إس بي إن'), ('FilGoal', 'فيل جول')]



# أسماء المواقع بالعربي — بنستخدمها بدل ما يظهر رابط إنجليزي للزائر
_DOMAIN_AR = [
    ('youm7', 'اليوم السابع'), ('vetogate', 'فيتو'), ('elbalad', 'البلاد'), ('almasryalyoum', 'المصري اليوم'),
    ('cairo24', 'القاهرة 24'), ('masrawy', 'مصراوي'), ('akhbarak', 'أخبارك'), ('elfagr', 'الفجر'),
    ('shorouknews', 'الشروق'), ('alwatannews', 'الوطن'), ('elwatannews', 'الوطن'), ('dostor', 'الدستور'),
    ('albawabhnews', 'البوابة نيوز'), ('mobtada', 'مبتدا'), ('filgoal', 'في الجول'), ('facebook', 'فيسبوك'),
    ('khalfelhadth', 'خلف الحدث'), ('open-meteo', 'أوبن ميتيو'), ('espn', 'إي إس بي إن'), ('google', 'جوجل'),
]
_URL_LIKE = re.compile(r'^(https?://|www\.)|^[\w.-]+\.[a-z]{2,}(/|$)', re.I)


def _src_label(label, url):
    t = str(label or '').strip()
    if t and not _URL_LIKE.match(t):
        return t
    hay = (t + ' ' + str(url or '')).lower()
    for key, ar in _DOMAIN_AR:
        if key in hay:
            return ar
    return 'المصدر الأصلي'

def _norm(t):
    if not isinstance(t, str):
        return t
    for a, b in _WORD_MAP:
        t = t.replace(a, b)
    return ''.join(_TXT_MAP.get(c, c) for c in t)


def _norm_story(st):
    for k in ('title', 'excerpt', 'kicker', 'note', 'caption', 'source'):
        if isinstance(st.get(k), str):
            st[k] = _norm(st[k])
    for src in (st.get('sources') or []):
        if isinstance(src, (list, tuple)) and src and isinstance(src[0], str):
            src[0] = _norm(src[0])
    for b in (st.get('blocks') or []):
        if isinstance(b, dict):
            for k in ('text', 'title', 'caption'):
                if isinstance(b.get(k), str):
                    b[k] = _norm(b[k])
    return st


for _st in (_DATA.get('stories') or []):
    _norm_story(_st)

try:
    from zoneinfo import ZoneInfo
    CAIRO = ZoneInfo('Africa/Cairo')
except Exception:
    CAIRO = datetime.timezone(datetime.timedelta(hours=2))

_AR_WD = {0: 'الاثنين', 1: 'الثلاثاء', 2: 'الأربعاء', 3: 'الخميس', 4: 'الجمعة', 5: 'السبت', 6: 'الأحد'}
_AR_MON = {1: 'يناير', 2: 'فبراير', 3: 'مارس', 4: 'أبريل', 5: 'مايو', 6: 'يونيو', 7: 'يوليو',
           8: 'أغسطس', 9: 'سبتمبر', 10: 'أكتوبر', 11: 'نوفمبر', 12: 'ديسمبر'}


def cairo_now():
    """الوقت الحالي بتوقيت القاهرة — مش توقيت السيرفر."""
    return datetime.datetime.now(CAIRO)


def _ar_digits(t):
    return str(t).translate(str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩'))


def ar_date(dt):
    return _ar_digits('%s %d %s %d' % (_AR_WD[dt.weekday()], dt.day, _AR_MON[dt.month], dt.year))


def ar_time(dt):
    return _ar_digits('%d:%02d' % (dt.hour % 12 or 12, dt.minute)) + ' ' + ('ص' if dt.hour < 12 else 'م')


def ar_stamp(iso):
    """يحوّل أي وقت ISO لتوقيت القاهرة بصيغة «16 ديسمبر 2026 — 6:30 م»، ولو الوقت في المستقبل بيرجع الوقت الحالي."""
    try:
        dt = datetime.datetime.fromisoformat(str(iso))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=CAIRO)
        dt = dt.astimezone(CAIRO)
        now = cairo_now()
        if dt > now:
            print('stamp in the future (%s) — clamped to now' % iso)
            dt = now
        return ar_date(dt) + ' — ' + ar_time(dt)
    except Exception as ex:
        print('stamp failed:', ex)
        return ''


TODAY = ar_date(cairo_now())  # تاريخ النهاردة بتوقيت القاهرة — بيتحسب مع كل بيلد

# سطر «آخر تحديث» في egypt.json بيتولد من updated_iso بتوقيت القاهرة، ويتكتب في الملف عشان الجافاسكريبت تقراه صح.
try:
    _ep = os.path.join(ROOT, 'egypt.json')
    _ed = json.load(open(_ep, encoding='utf-8'))
    _iso = _ed.get('updated_iso')
    if _iso:
        _st = ar_stamp(_iso)
        if _st and _st != _ed.get('updated'):
            _ed['updated'] = _st
            json.dump(_ed, open(_ep, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            print('egypt stamp:', _st)
except Exception as _ex:
    print('egypt stamp skipped:', _ex)
def spath(s):
    """مسار المقال: سلاج إنجليزي قصير بدل العربي (الروابط العربية بتتكسر في المشاركة)"""
    slug = s.get('slug') or s['id']
    return 'news-%s.html' % slug

STORIES = [s for s in _DATA['stories'] if not s.get('draft')]
_DRAFTS = len(_DATA['stories']) - len(STORIES)
if _DRAFTS:
    print('drafts skipped:', _DRAFTS)

# نشرة الرياضة اليومية: كل إصدار بيتضاف في sports.json وبس، والبناء بيرتبها من الأحدث للأقدم.
_SPORTS = os.path.join(ROOT, 'sports.json')
try:
    SPORTS = json.load(open(_SPORTS, encoding='utf-8'))
except Exception as _se:
    print('sports.json مش متقرأ:', _se)
    SPORTS = {'editions': []}

# ترتيب الأخبار من الأحدث للأقدم بالتاريخ والوقت الفعلي للنشر (published)،
# ولو مش موجود نرجع لترتيب الملف.
def _pub(s):
    v = s.get('published')
    if not v:
        return None
    try:
        return datetime.datetime.fromisoformat(v)
    except Exception:
        return None

_MIN = datetime.datetime.min.replace(tzinfo=datetime.timezone.utc)
STORIES.sort(key=lambda s: (_pub(s) or _MIN), reverse=True)

# أي خبر أقدم من أسبوع بينزل الأرشيف ومش بياخد مكان في أول الرئيسية.
CUTOFF = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=7)
RECENT = [s for s in STORIES if _pub(s) and _pub(s) >= CUTOFF]
if not RECENT:
    RECENT = STORIES[:8]          # لو الموقع واقف أسبوع، منسيبش الرئيسية فاضية
ARCHIVE = [s for s in STORIES if s not in RECENT]

def _hm(s):
    d = _pub(s)
    if not d:
        return ''
    h = d.hour % 12 or 12
    _t = '%d:%02d' % (h, d.minute)
    _t = _t.translate(str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩'))
    return _t + ' ' + ('ص' if d.hour < 12 else 'م')

def _full_dt(s):
    d = _pub(s)
    return (s.get('date', '') + (' - ' + _hm(s) if d else '')).strip()

SECS = [('ezba', 'أخبار العزبة', 'h-navy'), ('sherbin', 'أخبار شربين', 'h-navy'),
        ('dakahlia', 'أخبار الدقهلية', 'h-navy'), ('accidents', 'الحوادث', 'h-red'),
        ('sports', 'الرياضة', 'h-red'), ('world', 'العالم', 'h-navy'),
        ('variety', 'المنوعات', 'h-gold'),
        ('damietta', 'أخبار دمياط', 'h-navy'), ('education', 'تعليم', 'h-gold')]
SEC_LABEL = {k: v for k, v, _ in SECS}
SEC_COLOR = {k: c for k, _, c in SECS}

# كل خبر لازم يكون معاه صورة هيدر مصممة (1080×1350). لو مش موجودة بتتعمل هنا
# أوتوماتيك من صورة الخبر أو من صور القرية الحقيقية.
CARD_COLOR = {'ezba': '#0d2a4a', 'sherbin': '#0d2a4a', 'dakahlia': '#0d2a4a',
              'damietta': '#0d2a4a', 'governorates': '#2b6cb0', 'education': '#0f766e',
              'accidents': '#c8102e', 'sports': '#1f7a4d', 'world': '#1b3a5c', 'variety': '#d19a12'}
CARD_LABEL = {'ezba': 'العزبة', 'sherbin': 'شربين', 'dakahlia': 'الدقهلية',
              'damietta': 'دمياط', 'governorates': 'أخبار المحافظات', 'education': 'تعليم',
              'accidents': 'الحوادث', 'sports': 'الرياضة', 'world': 'العالم', 'variety': 'المنوعات'}


def ensure_card(s):
    fn = 'poster-%s.jpg' % s['id']
    if os.path.exists(os.path.join(ROOT, fn)):
        return fn
    try:
        from card_maker import make_card
    except Exception as _ce:
        print('card_maker مش متاح:', _ce)
        return None
    # شكل الكارت اللي زياد اختاره من صفحة الإدارة (اختياري):
    # {"bg": "#0d2a4a" | null, "accent": "#d19a12" | null, "icon": "cardicon-x.png" | null}
    card = s.get('card') if isinstance(s.get('card'), dict) else {}
    bg_color = str(card.get('bg') or '').strip() or None
    accent = str(card.get('accent') or '').strip() or None
    icon = str(card.get('icon') or '').strip() or None
    if icon and not os.path.exists(os.path.join(ROOT, icon)):
        icon = None
    photo = s['cover'] if str(s.get('cover', '')).startswith('photo-') else None
    if bg_color:
        photo = None
    if not photo and not bg_color and s.get('gallery'):
        photo = next((g for g in s['gallery'] if os.path.exists(os.path.join(ROOT, g))), None)
    h = int(hashlib.md5(s['id'].encode()).hexdigest()[:6], 16)
    make_card(os.path.join(ROOT, fn), s['title'], s.get('excerpt', ''), s.get('date', ''),
              list(dict.fromkeys(['عزبة_زكي',
                                  ('دمياط' if s['section'] == 'damietta' else ('العالم' if s['section'] == 'world' else 'الدقهلية')),
                                  CARD_LABEL.get(s['section'], 'عزبة زكي')])),
              CARD_LABEL.get(s['section'], 'عزبة زكي'), CARD_COLOR.get(s['section'], '#0d2a4a'),
              photo=photo, region=(0.5 if photo else 0.42 + (h % 17) / 100.0),
              zoom=(1.0 if photo else 1.15 + (h % 5) * 0.05),
              footer='موقع عزبة زكي - %s' % CARD_LABEL.get(s['section'], 'أخبار الدقهلية'),
              bg_color=bg_color, accent=accent, icon=(os.path.join(ROOT, icon) if icon else None))
    return fn


for _s in STORIES:
    _c = ensure_card(_s)
    if _c:
        _s['cover'] = _c

PHOTO_FILES = sorted({s['cover'] for s in STORIES} | {g for s in STORIES for g in s.get('gallery', [])} | {b['src'] for s in STORIES for b in s.get('blocks', []) if b.get('kind') == 'img' and b.get('src')})

I = {
    'speaker': '<path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a9 9 0 0 1 0 12"/>',
 'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3.2 3.4 3.2 14.6 0 18-3.2-3.4-3.2-14.6 0-18Z"/>',
 'home': '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
 'pin': '<path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
 'city': '<path d="M3 21h18"/><path d="M5 21V8l5-3v16"/><path d="M10 21V11h9v10"/><path d="M13 14h3M13 17h3"/>',
 'alert': '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r="1"/>',
 'ball': '<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 5h-5L8 10l4-3Z"/>',
 'star': '<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17.8 6.4 20l1.2-6.2L3 9.5l6.3-.8L12 3Z"/>',
 'cloud': '<circle cx="9" cy="11" r="3.2"/><path d="M10 17h8a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6-1.3"/><path d="M6 20l-1 2M11 20l-1 2M16 20l-1 2"/>',
 'phone': '<path d="M6 3h3l2 5-2 2a12 12 0 0 0 5 5l2-2 5 2v3a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2Z"/>',
 'fb': '<path d="M14 8h3V4h-3a5 5 0 0 0-5 5v3H6v4h3v6h4v-6h3l1-4h-4V9a1 1 0 0 1 1-1Z"/>',
 'clock': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 'cal': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 'users': '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 6a3 3 0 0 1 0 6"/><path d="M17 20a6 6 0 0 0-2-4.5"/>',
 'arrow': '<path d="M15 5l-7 7 7 7"/>',
 'send': '<path d="M21 3 3 10.5l7 2.5 2.5 7L21 3Z"/>',
 'yt': '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3V9Z"/>',
 'wa': '<path d="M20 12a8 8 0 0 1-12 7L4 20l1-4a8 8 0 1 1 15-4Z"/><path d="M9 9c0 4 3 6 6 6"/>',
 'tg': '<path d="M21 4 3 11l6 2 2 6 3-4 5 3 2-14Z"/>',
 'news': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h6M7 12h6M7 16h4"/><path d="M16 8h2M16 12h2"/>',
 'map': '<path d="M9 3 3 6v15l6-3 6 3 6-3V3l-6 3-6-3Z"/><path d="M9 3v15M15 6v15"/>',
}

def ic(n, cls=''):
    return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{I[n]}</svg>'

def e(t):
    return html.escape(str(t), quote=True)

def weather():
    url = ('https://api.open-meteo.com/v1/forecast?latitude=31.2039&longitude=31.5255'
           '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min'
           '&timezone=Africa%2FCairo&forecast_days=1')
    try:
        j = json.load(urllib.request.urlopen(url, timeout=15))
        c = j['current']; d = j['daily']
        return {'t': round(c['temperature_2m']), 'code': c['weather_code'],
                'max': round(d['temperature_2m_max'][0]), 'min': round(d['temperature_2m_min'][0]),
                'at': _ar_digits(datetime.datetime.now().strftime('%H:%M'))}
    except Exception as ex:
        print('weather failed:', ex); return None

W = weather()
WCODE = {0: 'صافي', 1: 'مشمس جزئياً', 2: 'مشمس جزئياً', 3: 'غائم', 45: 'شبورة', 48: 'شبورة',
         51: 'رذاذ', 53: 'رذاذ', 55: 'رذاذ', 61: 'مطر خفيف', 63: 'مطر', 65: 'مطر غزير',
         80: 'زخات مطر', 81: 'زخات مطر', 82: 'زخات غزيرة', 95: 'عاصفة رعدية', 96: 'عاصفة رعدية'}
def wdesc(c):
    return WCODE.get(c, 'أجواء متقلبة')

def nav(active):
    items = [('index.html', 'home', 'الرئيسية', 'home')]
    for slug, label, _ in SECS:
        href = 'sports.html' if slug == 'sports' else f'section-{slug}.html'
        items.append((href, slug, label, TILE_ICON[slug]))
    items.append(('sports.html#scoreboard', 'scoreboard', 'جدول المباشر', 'ball'))
    items.append(('weather.html', 'weather', 'الطقس', 'cloud'))
    # آخر الشريط: إشعاراتي، من نحن، اتصل بنا (زي ما زياد طلب)
    tail = [('about.html', 'about', 'من نحن', 'users'),
            ('contact.html', 'contact', 'تواصل', 'phone'),
            ('follow.html', 'follows', 'إشعاراتي', 'star')]
    out = []
    for href, key, label, ico in items:
        cur = ' aria-current="page"' if active == key else ''
        out.append(f'<a href="{href}"{cur}>{ic(ico)}{label}</a>')
    for href, key, label, ico in tail:
        cur = ' aria-current="page"' if active == key else ''
        out.append(f'<a class="nav__sec" href="{href}"{cur}>{ic(ico)}{label}</a>')
    return '\n'.join(out)


def navsub(active):
    """صف تاني تحت الشريط على الموبايل بس — عشان إشعاراتي يبقى ظاهر من غير سكرول."""
    # الترتيب في RTL: أول عنصر بيطلع يمين، فبنكتبهم بالعكس عشان «إشعاراتي» يبقى آخر واحد على الشمال
    tail = [('contact.html', 'contact', 'تواصل', 'phone'),
            ('about.html', 'about', 'من نحن', 'users'),
            ('follow.html', 'follows', 'إشعاراتي', 'star')]
    out = []
    for href, key, label, ico in tail:
        cur = ' aria-current="page"' if active == key else ''
        out.append(f'<a href="{href}"{cur}>{ic(ico)}{label}</a>')
    return '\n'.join(out)


WX_JS = '''
<script>
(function(){
  var g=function(i){return document.getElementById(i)};
  var t=g('wtemp'),x=g('wmax'),n=g('wmin'),d=g('wdesc'),u=g('wupd'),tb=g('ttemp'),wd=g('wwind'),hm=g('whum'),fl=g('wfeel');
  if(!t&&!tb) return;
  var C={0:'صافي',1:'مشمس جزئياً',2:'مشمس جزئياً',3:'غائم',45:'شبورة',48:'شبورة',51:'رذاذ',53:'رذاذ',55:'رذاذ',61:'مطر خفيف',63:'مطر',65:'مطر غزير',80:'زخات مطر',81:'زخات مطر',82:'زخات غزيرة',95:'عاصفة رعدية',96:'عاصفة رعدية'};
  function paint(j){
    var c=j.current,dl=j.daily;
    var T=Math.round(c.temperature_2m),MX=Math.round(dl.temperature_2m_max[0]),MN=Math.round(dl.temperature_2m_min[0]);
    var ad=function(v){return String(v).replace(/[0-9]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'[+c]})};
    if(t)t.textContent=ad(T)+'\u00b0';
    if(tb)tb.textContent=ad(T)+'\u00b0';
    if(x)x.textContent=ad(MX)+'\u00b0';
    if(n)n.textContent=ad(MN)+'\u00b0';
    if(d)d.textContent=C[c.weather_code]||'أجواء متقلبة';
    if(wd)wd.textContent=ad(Math.round(c.wind_speed_10m))+' كم في الساعة';
    if(hm)hm.textContent=ad(Math.round(c.relative_humidity_2m))+'%';
    if(fl)fl.textContent=ad(Math.round(c.apparent_temperature))+'°';
    if(u)u.textContent='آخر تحديث '+new Date().toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Cairo'});
  }
  function load(){
    fetch('https://api.open-meteo.com/v1/forecast?latitude=31.2039&longitude=31.5255&current=temperature_2m,weather_code,relative_humidity_2m,apparent_temperature,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=Africa%2FCairo&forecast_days=1',{cache:'no-store'})
      .then(function(r){return r.json()}).then(paint).catch(function(){});
  }
  load(); setInterval(load,300000);
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) load(); });
})();
</script>'''

OG_BRAND = 'og-brand.jpg'
# صفحة الإدارة السرية — مش متلينكة من أي مكان، وبنمنع أرشفتها في robots.txt
ADMIN_PAGE = 'admin-7k3q9m2x.html'
# كود تحقق Google Search Console (ميتا تاج). لو فاضي مفيش تاج بيتحط.
GSC_VERIFY = '9f460c06835c62b7'
# كود AdSense: حط هنا client id بالشكل ca-pub-XXXXXXXXXXXXXXXX لما الحساب يتقبل.
# وهو اللي بيولّد سكربت الإعلانات في <head> لكل الصفحات + ملف ads.txt تلقائي.
ADSENSE_CLIENT = 'ca-pub-5746991777980617'

# مساحات الإعلانات: بعد ما الحساب يتقبل وزياد يعمل وحدات إعلانية في AdSense،
# بيتحط هنا رقم data-ad-slot بتاع كل وحدة (أرقام بس) وهتشتغل أوتوماتيك في كل الصفحات.
# سايب فاضي = المكان موجود في القالب بس مش بيظهر منه أي حاجة لحد ما يتحط الرقم.
ADS_SLOTS = {
    'article-top': '',   # تحت العنوان فوق صورة المقال
    'article-mid': '',   # جوه نص المقال بعد الفقرة التانية
    'article-end': '',   # آخر المقال قبل الفوتر
    'home-mid':    '',   # الرئيسية بين بلوكات الأخبار
    'footer':      '',   # بانر أفقي في الفوتر — في كل الصفحات
}
ADS_FORMAT = {'footer': 'horizontal'}   # الباقي auto (متجاوب)


def ad_slot(key):
    """مكان إعلان واحد. بيرجع فاضي لو مفيش slot id — يعني مفيش أي ماركب في الصفحة."""
    sid = str(ADS_SLOTS.get(key) or '').strip()
    if not ADSENSE_CLIENT or not sid:
        return ''
    return ('<div class="adwrap adwrap--%s" data-ad="%s">'
            '<span class="adwrap__lbl">إعلان</span>'
            '<ins class="adsbygoogle" data-ad-client="%s" data-ad-slot="%s" '
            'data-ad-format="%s" data-full-width-responsive="true"></ins></div>'
            % (key, key, ADSENSE_CLIENT, e(sid), ADS_FORMAT.get(key, 'auto')))

def _cssv():
    try:
        _p = os.path.join(ROOT, 'static3.css')
        return hashlib.md5(open(_p, 'rb').read()).hexdigest()[:8] + str(int(os.path.getmtime(_p)))[-5:]
    except Exception:
        return '1'

CSSV = _cssv()

def _jsv():
    try:
        return hashlib.md5(open(os.path.join(ROOT, 'scoreboard.js'), 'rb').read()).hexdigest()[:8]
    except Exception:
        return '1'

JSV = _jsv()

def _wjsv():
    try:
        return hashlib.md5(open(os.path.join(ROOT, 'weather.js'), 'rb').read()).hexdigest()[:8]
    except Exception:
        return '1'

WJSV = _wjsv()

def _ljsv():
    try:
        return hashlib.md5(open(os.path.join(ROOT, 'listen.js'), 'rb').read()).hexdigest()[:8]
    except Exception:
        return '1'

LJSV = _ljsv()

def _wxav_ver():
    p = os.path.join(ROOT, 'audio', 'weather-today.mp3')
    try:
        st = os.stat(p)
        return hashlib.md5(('%d-%d' % (st.st_mtime, st.st_size)).encode()).hexdigest()[:8]
    except Exception:
        return ''

WXAUDIO_VER = _wxav_ver()

def _wxav():
    try:
        return hashlib.md5(open(os.path.join(ROOT, 'wx-alert.js'), 'rb').read()).hexdigest()[:8]
    except Exception:
        return '1'

WXAV = _wxav()


def _wxbv():
    try:
        return hashlib.md5(open(os.path.join(ROOT, 'wx-banner.js'), 'rb').read()).hexdigest()[:8]
    except Exception:
        return '1'


WXBANV = _wxbv()

def _mjsv():
    try:
        return hashlib.md5(open(os.path.join(ROOT, 'match.js'), 'rb').read()).hexdigest()[:8]
    except Exception:
        return '1'

MJSV = _mjsv()

def _fjsv():
    try:
        return hashlib.md5(open(os.path.join(ROOT, 'follow.js'), 'rb').read()).hexdigest()[:8]
    except Exception:
        return '1'

FJSV = _fjsv()

def _asv():
    import hashlib
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ad-services.js'), 'rb') as f:
            return hashlib.md5(f.read()).hexdigest()[:8]
    except Exception:
        return '1'


ASV = _asv()


def _safe_imgs(h):
    # أي صورة مسارها مش موجود متبانش كأيقونة مكسورة كبيرة
    return re.sub(r'<img (?![^>]*onerror)', '<img onerror="this.style.visibility=\'hidden\'" ', h)

# ---------------- هوية الموقع (مكان واحد يتغير لو الدومين اتغير) ----------------
SITE_NAME = 'عزبة زكي'
SITE_ALT = ['موقع عزبة زكي الإخباري', 'أخبار عزبة زكي', 'ezbet-zaki.github.io']

ONESIGNAL_APP_ID = '71d3ffb3-872b-4015-8c1c-57fdbc1796ca'
ONESIGNAL_SNIPPET = (
    '<script src="https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js" defer></script>\n'
    '<script>\n  window.OneSignalDeferred = window.OneSignalDeferred || [];\n'
    '  OneSignalDeferred.push(async function(OneSignal) {\n'
    '    await OneSignal.init({\n'
    '      appId: "%s",\n'
    # مسار الـ service worker صريح: يمنع انحراف الـ scope ويضمن إن الإشعارات توصل والتطبيق مقفول
    '      serviceWorkerPath: "OneSignalSDKWorker.js",\n'
    '      serviceWorkerParam: { scope: "/" },\n'
    '      autoPrompt: false,\n      promptOptions: { slidedown: { enabled: false, autoPrompt: false } },\n'
    '      notifyButton: { enable: false },\n'
    '      welcomeNotification: {\n'
    '        title: "عزبة زكي",\n'
    '        message: "تم تفعيل إشعارات عزبة زكي ✅ هتوصلك أخبار وماتشات عزبة زكي أول ما تنزل."\n'
    '      }\n'
    '    });\n  });\n</script>\n' % ONESIGNAL_APP_ID
)

def _nfv():
    """بصمة إصدار لملفات الجافاسكريبت المشتركة (إشعارات + شعارات) عشان المتصفح ما يخزّنش نسخة قديمة."""
    import hashlib
    h = hashlib.md5()
    try:
        base = os.path.dirname(os.path.abspath(__file__))
        for fn in ('notif-float.js', 'logo-fix.js'):
            with open(os.path.join(base, fn), 'rb') as f:
                h.update(f.read())
        return h.hexdigest()[:8]
    except Exception:
        return '1'


def _mjv():
    import hashlib
    try:
        return hashlib.md5(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'myfollows.js'), 'rb').read()).hexdigest()[:8]
    except Exception:
        return '1'


MJV = _mjv()


def _pbv():
    import hashlib
    try:
        return hashlib.md5(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page-bg.js'), 'rb').read()).hexdigest()[:8]
    except Exception:
        return '1'


PBV = _pbv()


def _lsv():
    import hashlib
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'live-strip.js'), 'rb') as f:
            return hashlib.md5(f.read()).hexdigest()[:8]
    except Exception:
        return '1'


def _scv():
    import hashlib
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'score_render.js'), 'rb') as f:
            return hashlib.md5(f.read()).hexdigest()[:8]
    except Exception:
        return '1'


def _pwav():
    import hashlib
    try:
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pwa.js'), 'rb') as f:
            return hashlib.md5(f.read()).hexdigest()[:8]
    except Exception:
        return '1'


PWAV = _pwav()
SCV = _scv()
LSV = _lsv()
NFV = _nfv()
OS_SNIPPET = ONESIGNAL_SNIPPET

SITE_BASE = 'https://ezbet-zaki.github.io/'   # ← يتغير هنا بس لو اتربط دومين خاص

def shell(title, desc, active, body, og=None, og_w=1200, og_h=630):
    og = og or OG_BRAND
    gsc = ('<meta name="google-site-verification" content="%s">\n' % GSC_VERIFY) if GSC_VERIFY else ''
    ads = ('<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=%s"'
           ' crossorigin="anonymous"></script>\n' % ADSENSE_CLIENT) if ADSENSE_CLIENT else ''
    wtop = ''
    if W:
        wtop = f'''<span class="topbar__item">{ic('cloud')}<b id="ttemp">{_ar_digits(W['t'])}°</b></span>
      <span class="topbar__item">{ic('pin')}عزبة زكي</span>'''
    return _safe_imgs(f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{gsc}{ads}<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{SITE_BASE}{og}">
<meta property="og:image:width" content="{og_w}">
<meta property="og:image:height" content="{og_h}">
<meta property="og:image:type" content="image/jpeg">
<meta name="twitter:image" content="{SITE_BASE}{og}">
<meta property="og:url" content="{SITE_BASE}">
<meta property="og:site_name" content="{SITE_NAME}">
<meta name="application-name" content="{SITE_NAME}">
<meta name="apple-mobile-web-app-title" content="{SITE_NAME}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#001a3f">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap" rel="stylesheet">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<meta name="robots" content="max-image-preview:large">
<link rel="alternate" type="application/rss+xml" title="عزبة زكي" href="feed.xml">
<script src="pwa.js?v={PWAV}"></script>
<script src="wx-banner.js?v={WXBANV}" defer></script>
<script src="listen.js?v={LJSV}" defer></script>
<link rel="stylesheet" href="style.css?v={CSSV}">
</head>
<body>
<div class="topbar">
  <div class="wrap topbar__in">
    <div class="topbar__side">
      <a class="topbar__item" href="about.html">من نحن</a>
      <span class="topbar__sep">|</span>
      <a class="topbar__item" href="contact.html">تواصل</a>
      <span class="topbar__social">
        <a class="s-fb" href="{FB}" target="_blank" rel="noopener" aria-label="فيسبوك">{ic('fb')}</a>
        <a class="s-yt" href="contact.html" aria-label="يوتيوب">{ic('yt')}</a>
        <a class="s-wa" href="contact.html" aria-label="واتساب">{ic('wa')}</a>
        <a class="s-tg" href="contact.html" aria-label="تيليجرام">{ic('tg')}</a>
      </span>
    </div>
    <div class="topbar__side topbar__side--mid">
      <span class="topbar__item">{ic('cal')}<span id="zzdate">{e(TODAY)}</span></span>
      <span class="topbar__item">{ic('clock')}<span id="zztime">--:--</span></span>
    </div>
    <div class="topbar__side">
      {wtop}
    </div>
  </div>
</div>
<header class="header">
  <h1 class="sr">عزبة زكي — أخبار كفر الترعة الجديد ومركز شربين ومحافظة الدقهلية</h1>
  <img class="header__img" src="header-1jan-1600.jpg?v=3" alt="عزبة زكي — الموقع الإخباري الرسمي — كفر الترعة الجديد، مركز شربين، دقهلية">
  <img class="header__logo" src="logo.png" alt="شعار موقع عزبة زكي">
</header>
<nav class="nav" aria-label="أقسام الموقع">
  <div class="wrap nav__in">
{nav(active)}
  </div>
</nav>
<main class="wrap main">
{body}
</main>
<footer class="footer">
  {ad_slot('footer')}
  <div class="wrap footer__in">
    <div class="footer__links">
      <a href="privacy.html">سياسة الخصوصية</a>
      <a href="terms.html">شروط الاستخدام</a>
      <a href="all-news.html">كل الأخبار</a>
      <a href="archive.html">الأرشيف</a>
      <a href="contact.html">تواصل</a>
    </div>
    <div class="footer__tag">معاً.. نبني مجتمعنا</div>
    <div>موقع عزبة زكي الإخباري — {e(TODAY)}</div>
  </div>
</footer>
<script>
(function(){{
  var d=document.getElementById('zzdate'), t=document.getElementById('zztime');
  function tick(){{
    var n=new Date();
    try{{ if(d) d.textContent=n.toLocaleDateString('ar-EG',{{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Africa/Cairo'}}); }}catch(x){{}}
    if(t) t.textContent=n.toLocaleTimeString('ar-EG',{{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Cairo'}});
  }}
  tick(); setInterval(tick,15000);
}})();
</script>
{WX_JS}
{OS_SNIPPET}<script src="wx-alert.js?v={WXAV}" defer></script>
<script src="notif-float.js?v={NFV}" defer></script>
<script src="logo-fix.js?v={NFV}" defer></script>
<script src="ar-digits.js?v=1" defer></script>
<script src="stats.js?v=1" defer></script>
<script src="score_render.js?v={SCV}" defer></script>
<script src="live-strip.js?v={LSV}" defer></script>
<script src="scoreboard.js?v={JSV}" defer></script>
<script src="page-bg.js?v={PBV}" defer></script>
<script src="myfollows.js?v={MJV}" defer></script>
<script>
/* مساحات الإعلانات: بنعمل push لكل وحدة، وبانظهر شكل الحاوية بس لما إعلان يتملى.
   لو الإعلان متملاش، الحاوية بتفضل من غير أي حدود ولا لون — مفيش فراغ ولا layout shift. */
(function(){{
  var wraps=[].slice.call(document.querySelectorAll('.adwrap'));
  if(!wraps.length) return;
  function fill(w){{ w.classList.add('is-filled'); }}
  wraps.forEach(function(w){{
    var ins=w.querySelector('ins.adsbygoogle');
    if(!ins) return;
    try{{ (window.adsbygoogle=window.adsbygoogle||[]).push({{}}); }}catch(err){{}}
    function check(){{
      var st=ins.getAttribute('data-ad-status');
      if(st==='filled') fill(w);
      else if(st==='unfilled'){{ w.classList.remove('is-filled'); }}
    }}
    try{{ new MutationObserver(check).observe(ins,{{attributes:true,attributeFilter:['data-ad-status']}}); }}catch(err){{}}
    setTimeout(check,1200);
    setTimeout(check,3000);
  }});
}})();
</script>
<script src="ny2027.js?v=7" defer></script>
<script src="ad-services.js?v={ASV}" defer></script>
</body>
</html>
''')

TILE_COLOR = {'ezba': '#0d2a4a', 'sherbin': '#c8102e', 'dakahlia': '#1f5fa8',
              'accidents': '#d00000', 'sports': '#1f7a4d', 'world': '#1b3a5c', 'variety': '#d19a12',
              'governorates': '#2b6cb0', 'education': '#0f766e', 'damietta': '#0b6e99'}
TILE_ICON = {'ezba': 'news', 'sherbin': 'pin', 'dakahlia': 'map',
             'accidents': 'alert', 'sports': 'ball', 'world': 'globe', 'variety': 'star',
             'governorates': 'city', 'education': 'cal', 'damietta': 'pin'}

def by_sec(slug):
    return [s for s in RECENT if s['section'] == slug]

def img_for(s):
    return 'thumb-' + s['cover'] if s['cover'].startswith('poster-') else s['cover']

def slide_img(s):
    return 'slide-' + s['cover'] if s['cover'].startswith('poster-') else s['cover']

def latest_block():
    rows = ''.join(f'''<a class="latest__row" href="news-{x['id']}.html">
      <span class="latest__sec" style="background:{SEC_COLOR[x['section']]}">{e(SEC_LABEL[x['section']])}</span>
      <span class="latest__t">{e(x['title'])}</span>
      <span class="latest__d">{e(_full_dt(x))}</span>
    </a>''' for x in RECENT[:10])
    more = ('<a class="latest__more" href="all-news.html">كل الأخبار</a> '
            + ('<a class="latest__more" href="archive.html">الأرشيف</a>' if ARCHIVE else ''))
    return f'''<section class="latest">
  <div class="latest__head"><span>آخر الأخبار{ic('news')}</span>{more}</div>
  <div class="latest__list">{rows}</div>
</section>'''

def mostread_row(i, s):
    return f'''<a href="{spath(s)}">
  <span class="n">{_ar_digits(i)}</span>
  <span class="t">{e(s['title'])}</span>
  <img src="{img_for(s)}" alt="" loading="lazy">
</a>'''

def scard(slug):
    label = SEC_LABEL[slug]
    items = by_sec(slug)
    head = f'<div class="scard__head {SEC_COLOR[slug]}"><span>{label}{ic(TILE_ICON[slug])}</span><span class="secf secf--card" data-section-btn="{slug}"></span></div>'
    if not items:
        return f'<section class="scard">{head}<div class="empty">مفيش أخبار جديدة في القسم ده.</div></section>'
    s = items[0]
    return f'''<section class="scard">{head}
  <div class="scard__body">
    <a class="scard__img" href="{spath(s)}"><img src="{img_for(s)}" alt="{e(s['title'])}" loading="lazy"></a>
    <div class="scard__txt"><h4><a href="{spath(s)}">{e(s['title'])}</a></h4>
      <a class="scard__more" href="{spath(s)}">{ic('arrow')}اقرأ المزيد</a></div>
  </div>
</section>'''

def weather_card():
    if not W:
        return ''
    return f'''<section class="wcard">
  <div class="wcard__head"><span>الطقس في عزبة زكي شربين</span>{ic('cloud')}</div>
  <div class="wcard__body">
    <div class="wcard__main">
      <div class="wcard__now"><div class="wcard__temp" id="wtemp">{_ar_digits(W['t'])}°</div><div class="wcard__desc" id="wdesc">{wdesc(W['code'])}</div></div>
      <div class="wcard__rows">
        <div class="wcard__row"><b id="wmax">{_ar_digits(W['max'])}°</b><span>العظمى</span></div>
        <div class="wcard__row"><b id="wmin">{_ar_digits(W['min'])}°</b><span>الصغرى</span></div>
      </div>
    </div>
    <div class="wcard__row wcard__row--extra">
      <div class="wcard__row"><b id="wwind">—</b><span>رياح كم في الساعة</span></div>
      <div class="wcard__row"><b id="whum">—</b><span>رطوبة</span></div>
      <div class="wcard__row"><b id="wfeel">—</b><span>إحساس</span></div>
    </div>
  </div>
  <a class="wcard__more" href="weather.html">مزيد من التفاصيل {ic('arrow')}</a>
  <div class="wcard__upd" id="wupd">آخر تحديث {W['at']}</div>
  </div>
</section>'''

def home():
    slides = []
    _photos = RECENT[:5] or STORIES[:1]
    for i, s in enumerate(_photos):
        cls = 'slide is-active' if i == 0 else 'slide'
        if s['cover'].startswith('poster-'):
            cls += ' is-poster'
        _w = s['title'].split()
        if len(_w) > 5:
            _h = (_w.index('..') + 1) if '..' in _w else (len(_w) + 1) // 2
            t = '<span>' + e(' '.join(_w[:_h])) + '</span> ' + e(' '.join(_w[_h:]))
        else:
            t = e(s['title'])
        cap = '' if s['cover'].startswith('poster-') else f'<div class="slide__cap"><h2 class="slide__title">{t}</h2></div>'
        if s['cover'].startswith('poster-'):
            _img = (f'<picture><source media="(max-width:899px)" srcset="{s["cover"]}">'
                    f'<img src="{slide_img(s)}" alt="{e(s["title"])}"></picture>')
        else:
            _img = f'<img src="{slide_img(s)}" alt="{e(s["title"])}">'
        slides.append(f'''<a class="{cls}" href="{spath(s)}" aria-label="{e(s['title'])}">
  {_img}
  <span class="slide__kicker">{ic('pin')}{e(SEC_LABEL[s['section']])}</span>
  {cap}
</a>''')
    dots = ''.join(f'<button type="button" aria-selected="{"true" if i==0 else "false"}" aria-label="{i+1}"></button>' for i in range(len(slides)))
    navbtns = ''
    if len(slides) > 1:
        navbtns = ('<button class="slider__nav slider__nav--prev" type="button" aria-label="السابق">›</button>'
                   '<button class="slider__nav slider__nav--next" type="button" aria-label="التالي">‹</button>'
                   '<div class="slider__dots">' + dots + '</div>')
    tiles = ''.join(
        f'<a href="section-{k}.html"><span style="color:{TILE_COLOR[k]}">{ic(TILE_ICON[k])}</span>{label}</a>'
        for k, label, _ in SECS)
    most = ''.join(mostread_row(i + 1, x) for i, x in enumerate(RECENT[:5]))
    body = f'''<div class="slider slider--hero">
    <div class="slider__track">
{''.join(slides)}
    </div>
    {navbtns}
  </div>
<div class="bottom bottom--cards">
  <div class="panel">
    <div class="panel__head"><span>أقسام الموقع{ic('city')}</span></div>
    <div class="cats">{tiles}</div>
    <a class="sendbtn" href="{MSG}" target="_blank" rel="noopener">{ic('send')}<span>ابعت خبر</span></a>
  </div>
{scard('sherbin')}
{scard('accidents')}
{scard('sports')}
{weather_card()}
</div>
{latest_block()}
{ad_slot('home-mid')}
<section class="panel panel--wide">
  <div class="panel__head"><span>الأكثر قراءة{ic('star')}</span></div>
  <div class="mostread">{most}</div>
</section>
<script>
(function(){{
  var slides=[].slice.call(document.querySelectorAll('.slide'));
  var dots=[].slice.call(document.querySelectorAll('.slider__dots button'));
  if(!slides.length) return;
  var i=0, timer;
  function go(k){{
    i=(k+slides.length)%slides.length;
    slides.forEach(function(s,j){{ s.classList.toggle('is-active', j===i); }});
    dots.forEach(function(b,j){{ b.setAttribute('aria-selected', j===i ? 'true':'false'); }});
  }}
  function auto(){{ clearInterval(timer); timer=setInterval(function(){{ go(i+1); }}, 6000); }}
  dots.forEach(function(b,j){{ b.addEventListener('click', function(){{ go(j); auto(); }}); }});
  var p=document.querySelector('.slider__nav--prev'), n=document.querySelector('.slider__nav--next');
  if(p) p.addEventListener('click', function(){{ go(i-1); auto(); }});
  if(n) n.addEventListener('click', function(){{ go(i+1); auto(); }});
  auto();
}})();
</script>'''
    _home_html = shell('عزبة زكي — الموقع الإخباري', 'أخبار عزبة زكي وكفر الترعة الجديد ومركز شربين ومحافظة الدقهلية.', 'home', '<div id="ezlive" class="ezls" aria-live="polite"></div>' + body)
    open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(
        _home_html.replace('</body>', '<script src="follow.js?v=%s" defer></script>\n</body>' % FJSV))


def section_page(slug, label):
    items = by_sec(slug)
    if items:
        inner = '<div class="archive">' + ''.join(
            f'<a class="arch" href="{spath(s)}"><img src="{img_for(s)}" alt="{e(s["title"])}" loading="lazy">'
            f'<div><h3>{e(s["title"])}</h3><time>{e(s["date"])}</time><p>{e(s["excerpt"])}</p></div></a>' for s in items) + '</div>'
    else:
        inner = '<div class="empty">مفيش أخبار جديدة في القسم ده.</div>'
    body = f'''<h1 class="sr">{e(label)} — عزبة زكي، كفر الترعة الجديد، مركز شربين، الدقهلية</h1>
<section class="panel">
  <div class="panel__head"><span>{ic(TILE_ICON[slug])}{e(label)}</span><span class="secf" data-section-btn="{slug}"></span></div>
  {inner}
</section>'''
    open(os.path.join(OUT, f'section-{slug}.html'), 'w', encoding='utf-8').write(
        shell(f'{label} — عزبة زكي', f'{label} من موقع عزبة زكي.', slug, body)
        .replace('</body>', '<script src="follow.js?v=%s" defer></script>\n</body>' % FJSV))


def story(s):
    parts = []
    for b in s['blocks']:
        if b['kind'] == 'p':
            parts.append(f'<p>{e(b["text"])}</p>')
        elif b['kind'] == 'h':
            parts.append(f'<h3>{e(b["text"])}</h3>')
        elif b['kind'] == 'links':
            # صندوق روابط داخلية: بيدعم [{label, url}] أو [[label, url]]
            _ls = []
            for it in (b.get('items') or []):
                if isinstance(it, dict):
                    _lab, _u = it.get('label') or it.get('title') or '', it.get('url') or it.get('href') or ''
                else:
                    _lab, _u = (it + ['', ''])[:2]
                if _lab and _u:
                    _ls.append('<li><a href="%s" style="color:#ffd166">%s</a></li>' % (e(_u), e(_lab)))
            if _ls:
                parts.append('<div class="ilinks" style="background:rgba(13,42,74,.55);border:1px solid #1e4a7a;'
                             'border-radius:12px;padding:12px 14px;margin:0 0 16px;line-height:2">'
                             '<b style="display:block;margin-bottom:6px;color:#ffd166">' + e(b.get('title') or 'اقرأ كمان على الموقع') + '</b>'
                             '<ul style="margin:0;padding-inline-start:18px">' + ''.join(_ls) + '</ul></div>')
        elif b['kind'] == 'img':
            parts.append('<figure class="artfig"><img src="%s" alt="%s" loading="lazy"></figure>'
                         % (e(b['src']), e(b.get('alt') or s['title'])))
        elif b['kind'] == 'note':
            parts.append('<div style="background:#fff8e1;border-right:5px solid #d19a12;border-radius:10px;'
                         'padding:12px 14px;margin:0 0 16px;font-weight:700;color:#5a4300;line-height:1.9">'
                         + e(b['text']) + '</div>')
        else:
            parts.append('<ul>' + ''.join(f'<li>{e(x)}</li>' for x in b['items']) + '</ul>')
    # إعلان جوه المقال بعد الفقرة التانية (لو فيه أقل من فقرتين، مفيش إعلان نصّي)
    _mid = ad_slot('article-mid')
    if _mid:
        _seen = 0
        for _i, _p in enumerate(parts):
            if _p.startswith('<p>'):
                _seen += 1
                if _seen == 2:
                    parts.insert(_i + 1, _mid)
                    break
    gal = ''
    if s.get('gallery'):
        gal = '<div class="strip">' + ''.join(
            f'<img src="{g}" alt="{e(s.get("galleryLabel") or "صور من الخبر")}" loading="lazy">' for g in s['gallery']) + '</div>'
    q = f'<div class="question"><b>سؤال للناس</b><p>{e(s["question"])}</p></div>' if s.get('question') else ''
    srcs = s.get('sources') or []
    srcs_html = ''
    if srcs:
        srcs_html = ('<div class="srcs"><b>روابط المصادر</b><ul>' + ''.join(
            '<li><a href="%s" target="_blank" rel="noopener nofollow">%s</a> — %s</li>'
            % (e(u), e(_src_label(t, u)), e(dd)) for t, u, dd in srcs) + '</ul></div>')
    portrait = ' is-portrait' if s['cover'].startswith(('cover-', 'poster-')) else ''
    upd = ''
    _corr = s.get('correction') or {}
    if _corr:
        upd += ('<div class="upd upd--corr"><div class="upd__h">%s</div>%s</div>'
                % (e(_corr.get('title') or 'تصحيح وتوضيح'),
                   ''.join('<p>%s</p>' % e(t) for t in (_corr.get('paras') or []) if t)))
    for u in (s.get('updates') or []):
        _t = u.get('title')
        _img = ''
        if u.get('img'):
            _img = '<img class="upd__img" src="%s" alt="%s" loading="lazy">' % (e(u['img']), e(u.get('imgAlt') or _t or ''))
            if u.get('imgLabel'):
                _img += '<div class="upd__cap">%s</div>' % e(u['imgLabel'])
        upd += ('<div class="upd"><div class="upd__h">تحديث — %s</div>%s%s%s</div>'
                % (e(u.get('at', '')), ('<h4 class="upd__t">%s</h4>' % e(_t)) if _t else '',
                   ''.join('<p>%s</p>' % e(t) for t in (u.get('paras') or [u.get('text', '')]) if t), _img))
    covercap = ('<div class="leadcap">%s</div>' % e(s['coverCaption'])) if s.get('coverCaption') else ''
    _rel = related_stories(s)
    rel_html = ''
    if _rel:
        rel_html = ('<div class="rel"><b>أخبار ذات صلة</b><ul>' + ''.join(
            '<li><a href="%s">%s</a></li>' % (spath(x), e(x['title'])) for x in _rel) + '</ul></div>')
    _nav = ''
    _idx = next((k for k, x in enumerate(STORIES) if x['id'] == s['id']), None)
    if _idx is not None:
        _bits = []
        if _idx > 0:
            _p = STORIES[_idx - 1]
            _bits.append('<a href="%s" style="display:block;background:rgba(13,42,74,.55);border:1px solid #1e4a7a;border-radius:12px;padding:10px 12px;text-decoration:none;color:#eaf2fa"><span style="display:block;font-size:12px;color:#8fb4d6;margin-bottom:4px">الخبر الأحدث</span><b style="font-size:14.5px;line-height:1.7">%s</b></a>'
                         % (spath(_p), e(_p['title'])))
        if _idx + 1 < len(STORIES):
            _n2 = STORIES[_idx + 1]
            _bits.append('<a href="%s" style="display:block;background:rgba(13,42,74,.55);border:1px solid #1e4a7a;border-radius:12px;padding:10px 12px;text-decoration:none;color:#eaf2fa"><span style="display:block;font-size:12px;color:#8fb4d6;margin-bottom:4px">الخبر الأقدم</span><b style="font-size:14.5px;line-height:1.7">%s</b></a>'
                         % (spath(_n2), e(_n2['title'])))
        if _bits:
            _nav = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0">' + ''.join(_bits) + '</div>'
    listen_btn = ''
    if s.get('audio'):
        _ap = os.path.join(ROOT, s['audio'])
        _av = ''
        try:
            _st2 = os.stat(_ap)
            _av = '?v=%x' % ((int(_st2.st_mtime) * 1000003 + _st2.st_size) & 0xffffffff)
        except Exception:
            _av = ''
        listen_btn = ('<button type="button" class="listen" data-audio="%s" data-label="اسمع الخبر" aria-pressed="false">'
                      % e(s['audio'] + _av)) + ic('speaker') + '<span class="listen__dot"></span><span class="listen__txt">اسمع الخبر</span></button>'
    lead_img = ''
    if (s.get('cover') or '').strip():
        lead_img = ('<img class="lead%s" src="%s" alt="%s" fetchpriority="high" decoding="async">'
                    % (portrait, s['cover'], e(s['title'])))
    _sec_href = 'sports.html' if s['section'] == 'sports' else 'section-%s.html' % s['section']
    _crumb = ('<nav class="crumbs" aria-label="مسار التصفح" style="font-size:13px;color:#a8c4de;margin:0 0 10px;line-height:1.9">'
              '<a href="index.html" style="color:#a8c4de">الرئيسية</a> <span aria-hidden="true">›</span> '
              '<a href="%s" style="color:#a8c4de">%s</a> <span aria-hidden="true">›</span> '
              '<span>%s</span></nav>' % (_sec_href, e(SEC_LABEL[s['section']]), e(s['title'])))
    body = f'''<article class="story">
  {_crumb}
  <div class="story__meta"><span class="story__kicker">{e(s.get('kicker') or SEC_LABEL[s['section']])}</span><span>{e(s['date'])}</span><span>·</span><span>المصدر: {e(s['source'])}</span></div>
  {listen_btn}
  <h1>{e(s['title'])}</h1>
  {upd}
  {ad_slot('article-top')}
  {lead_img}
  {covercap}
  {''.join(parts)}
  {gal}
  {q}
  {srcs_html}
  {rel_html}
  {_nav}
  {ad_slot('article-end')}
  <div class="src">النص والصور منشورة على موقع عزبة زكي — {e(s['date'])}.</div>
</article>'''
    _og, _ogw, _ogh = OG_BRAND, 1200, 630
    if s['cover'].startswith('poster-'):
        _sl = 'slide-' + s['cover']
        if os.path.exists(os.path.join(OUT, _sl)):
            _og, _ogw, _ogh = _sl, 1080, 607
    elif s['cover'].startswith(('photo-', 'cover-')):
        _og = s['cover']
    open(os.path.join(OUT, spath(s)), 'w', encoding='utf-8').write(
        shell(f"{s['title']} — عزبة زكي", s['excerpt'], s['section'], body,
              _og, _ogw, _ogh))
    # تحويل من الرابط العربي القديم للسلاج الإنجليزي (اللينكات اللي اتشاركت قبل كده)
    if (s.get('slug') or s['id']) != s['id']:
        new = spath(s)
        open(os.path.join(OUT, 'news-%s.html' % s['id']), 'w', encoding='utf-8').write(
            '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
            '<meta name="robots" content="noindex">'
            '<link rel="canonical" href="' + new + '">'
            '<meta http-equiv="refresh" content="0; url=' + new + '">'
            '<title>' + s['title'].replace('<', '') + '</title></head>'
            '<body><p>الخبر اتنقل لصفحة جديدة على الموقع: <a href="' + new + '">اضغط هنا للخبر الجديد</a></p>'
            '<script>location.replace(' + repr(new) + ')</script></body></html>')


_REL_PLACES = ('ميت غمر', 'المنصورة', 'دمياط', 'دكرنس', 'السنبلاوين', 'منية النصر', 'طلخا', 'بلقاس',
               'شربين', 'كوم النور', 'سمبو', 'كفر الترعة', 'عزبة زكي', 'الدقهلية')


def related_stories(s, n=6):
    """أخبار ذات صلة: نفس المكان الأول، وبعدين نفس القسم — عشان كل خبر يوصل للي جنبه."""
    others = [x for x in STORIES if x['id'] != s['id']]
    def blob(x):
        return x['title'] + ' ' + (x.get('excerpt') or '')
    out = []
    for pl in [q for q in _REL_PLACES if q in blob(s)]:
        for x in others:
            if x in out or pl not in blob(x):
                continue
            out.append(x)
            if len(out) >= n:
                return out
    for x in others:
        if len(out) >= n:
            break
        if x in out:
            continue
        if x.get('section') == s.get('section'):
            out.append(x)
    return out[:n]


def page(name, title, desc, active, inner):
    open(os.path.join(OUT, name), 'w', encoding='utf-8').write(shell(title, desc, active, f'<section class="page">{inner}</section>'))



# ---------------- نشرة الرياضة ----------------
def _nl_blocks(blocks):
    out = []
    for b in blocks:
        out.append('<div class="nlblk"><h4>%s</h4><ul>%s</ul></div>' % (
            e(b['h']), ''.join('<li>%s</li>' % e(x) for x in b['items'])))
    return ''.join(out)


def _nl_video(v):
    if not v:
        return ''
    if v.get('type') == 'file':
        pos = ' poster="%s"' % v['poster'] if v.get('poster') else ''
        return ('<div class="nlvid"><video controls playsinline preload="metadata"%s>'
                '<source src="%s" type="video/mp4"></video>'
                '<p class="nlvid__dl"><a href="%s" target="_blank" rel="noopener">لينك الفيديو المباشر</a>'
                ' · لو المشغّل مش شغال عندك، افتحه من اللينك.</p></div>' % (pos, v['url'], v['url']))
    return ('<div class="nlvid nlvid--link"><a class="nlplay" href="%s" target="_blank" rel="noopener">'
            '<span class="nlplay__i">&#9654;</span><span class="nlplay__t">شغّل النشرة</span></a>'
            '<p class="note">الفيديو منشور على %s.</p></div>') % (v['url'], e(v.get('where') or 'صفحة عزبة زكي'))


def _nl_edition(ed, lead=False):
    body = ''
    if ed.get('lead'):
        body += '<p class="nllead">%s</p>' % e(ed['lead'])
    body += _nl_video(ed.get('video'))
    body += _nl_blocks(ed.get('blocks', []))
    if lead:
        badge = 'أحدث نشرة' if ed.get('_today') else 'آخر نشرة منشورة'
        return ('<article class="nled nled--open"><div class="nled__head"><span class="nled__badge">%s</span>'
                '<h3>%s</h3><time>%s</time></div>%s</article>') % (badge, e(ed['title']), _ar_digits(e(ed['date'])), body)
    return ('<details class="nled"><summary><span class="nled__d">%s</span><span class="nled__t">%s</span></summary>'
            '<div class="nled__body">%s</div></details>') % (_ar_digits(e(ed['date'])), e(ed['title']), body)





TEAM_LOGOS = {
    'أبو قير للأسمدة': 'logos/812.png', 'الأهلي': 'logos/1.png', 'الاتحاد السكندري': 'logos/13.png',
    'البنك الأهلي': 'logos/2188.png', 'الجونة': 'logos/617.png', 'الزمالك': 'logos/2.png',
    'الشرقية إنبي': 'logos/150.png', 'القناة': 'logos/12.png', 'المصري': 'logos/8.png',
    'المقاولون العرب': 'logos/11.png', 'بترول أسيوط': 'logos/610.png', 'بيراميدز': 'logos/1451.png',
    'زد': 'logos/1683.png', 'سموحة': 'logos/860.png', 'سيراميكا كليوباترا': 'logos/12723.png',
    'طلائع الجيش': 'logos/304.png', 'غزل المحلة': 'logos/7.png',
    'منتخب السويس بتروجيت': 'logos/653.png', 'مودرن سبورت': 'logos/12724.png',
    'وادي دجلة': 'logos/1016.png',
}

def team_initials(name):
    """أول حرفين من اسم الفريق — بادج بديل مصمم بدل علامة استفهام."""
    words = [w for w in str(name or '').split() if w]
    if not words:
        return '؟'
    if len(words) == 1:
        return words[0][:2]
    return (words[0][:1] + words[1][:1])

def _logo_file_ok(path):
    """نتأكد إن ملف الشعار موجود فعلًا في الريبو، مش بس مسجّل في القاموس."""
    try:
        return bool(path) and os.path.isfile(os.path.join(ROOT, path))
    except Exception:
        return False

def team_logo(name):
    """شعار النادي من ملفات الموقع (مصدرها في الجول). بيرجع المسار أو '' لو الفريق مش معروف أو الملف ناقص."""
    n = str(name or '').strip()
    cand = ''
    if n in TEAM_LOGOS:
        cand = TEAM_LOGOS[n]
    else:
        norm = n.replace('ـ', '').replace('  ', ' ').strip()
        for k, v in TEAM_LOGOS.items():
            kk = k.replace('ـ', '')
            if kk == norm or kk in norm or norm in kk:
                cand = v
                break
    return cand if _logo_file_ok(cand) else ''

def _ph_span(name, cls='tlogo'):
    return '<span class="%s tlogo--ph" aria-hidden="true">%s</span>' % (cls, e(team_initials(name)))

def _logo_img(name):
    """صورة شعار النادي لو عندنا شعاره، وإلا بادج بأول حرفين."""
    lg = team_logo(name)
    return ('<img class="tlogo" src="%s" alt="" width="26" height="26" loading="lazy">' % lg) if lg else _ph_span(name)

def team_cell(name, cls=''):
    lg = team_logo(name)
    img = ('<img class="tlogo" src="%s" alt="" width="26" height="26" loading="lazy">' % lg) if lg else _ph_span(name)
    return '<span class="tcell %s">%s<span class="tname">%s</span></span>' % (cls, img, e(str(name)))


# أسماء بديلة معروفة إعلاميًا (زي: بيراميدز = الأهرام)
TEAM_ALIAS = {'بيراميدز': 'بيراميدز (الأهرام)'}


def team_alias(n):
    k = str(n or '').strip()
    return TEAM_ALIAS.get(k, n)

def _egypt_table_html():
    """جدول ترتيب الدوري المصري كامل مكتوب في الـHTML نفسه (مش مستني جافاسكريبت)."""
    try:
        d = json.load(open(os.path.join(ROOT, 'egypt.json'), encoding='utf-8'))
    except Exception:
        return '<div class="sb-empty">مفيش بيانات ترتيب متاحة دلوقتي.</div>'
    rows = d.get('standings') or []
    if not rows:
        return '<div class="sb-empty">مفيش بيانات ترتيب متاحة دلوقتي.</div>'
    body = []
    for r in rows:
        gf, ga = r.get('gf'), r.get('ga')
        gd = '' if gf is None or ga is None else ('+' if gf - ga > 0 else '') + str(gf - ga)
        body.append('<tr><td class="st-rank"><span class="st-rk">%s</span></td><td class="st-team">%s</td><td>%s</td>'
                    '<td class="st-hide">%s</td><td class="st-hide">%s</td><td class="st-hide">%s</td>'
                    '<td class="st-hide">%s</td><td class="st-hide">%s</td><td class="st-gd">%s</td><td class="st-pts">%s</td></tr>' % (
                        _ar_digits(r.get('rank')), team_cell(team_alias(r.get('team'))), _ar_digits(r.get('played')),
                        _ar_digits(r.get('won')), _ar_digits(r.get('drawn')),
                        _ar_digits(r.get('lost')), _ar_digits(gf), _ar_digits(ga), _ar_digits(gd), _ar_digits(r.get('points'))))
    return ('<div class="st-card"><div class="st-card__head"><span class="st-card__t">جدول ترتيب الدوري المصري الممتاز</span>'
            '<span class="st-card__hint">اسحب الجدول أفقيًا على الموبايل</span></div>'
            '<div class="st-wrap"><table class="st"><thead><tr><th>#</th><th class="st-team">الفريق</th><th>لعب</th>'
            '<th class="st-hide">فوز</th><th class="st-hide">تعادل</th><th class="st-hide">خسارة</th>'
            '<th class="st-hide">له</th><th class="st-hide">عليه</th><th>+/-</th><th>نقاط</th></tr></thead><tbody>'
            + ''.join(body) + '</tbody></table></div></div>'
            '<div class="sb-note">%s%s<br><span class="sb-note2">الترتيب بيتحدث بعد اعتماد نتائج الجولة</span></div>' % (e(d.get('standings_source') or 'الدوري المصري'),
                                                 (' — آخر تحديث: ' + e(ar_stamp(d['updated_iso']) or d.get('updated'))) if (d.get('updated_iso') or d.get('updated')) else ''))

def _egypt_results_html():
    """نتايج ماتشات الدوري المصري اللي خلصت — كل فريق جنبه هدفه عشان مفيش لبس في الترتيب."""
    try:
        d = json.load(open(os.path.join(ROOT, 'egypt.json'), encoding='utf-8'))
    except Exception:
        return ''
    rows = d.get('results') or []
    if not rows:
        return ''
    out = []
    for r in rows:
        hs, as_ = r.get('hs'), r.get('as')
        if hs is None or as_ is None:
            try:
                hs, as_ = [x.strip() for x in str(r.get('score', '')).split('-')]
            except Exception:
                hs, as_ = '—', '—'
        meta = ' · '.join(x for x in [r.get('round', ''), r.get('date', '')] if x)
        out.append('<div class="mt is-done"><div class="mt__r">'
                   '<div class="mt__s mt__s--h"><span class="tcell"><span class="tname">%s</span>%s</span><b class="mt__sc">%s</b></div>'
                   '<div class="mt__m"><span class="mt__st">انتهت</span></div>'
                   '<div class="mt__s mt__s--a"><b class="mt__sc">%s</b><span class="tcell">%s<span class="tname">%s</span></span></div>'
                   '</div>%s</div>' % (
                       e(r.get('home', '')), _logo_img(r.get('home', '')), _ar_digits(hs),
                       _ar_digits(as_), _logo_img(r.get('away', '')), e(r.get('away', '')),
                       ('<div class="mt__meta">%s</div>' % e(meta)) if meta else ''))
    return ('<div class="sb-league"><div class="sb-league__h">الدوري المصري<span>%s</span></div>' % (
                ('ماتش واحد' if len(rows) == 1 else ('ماتشين' if len(rows) == 2 else ((_ar_digits('%d ماتشات' % len(rows))) if len(rows) <= 10 else (_ar_digits('%d ماتش' % len(rows))))))) + ''.join(out) + '</div>'
            '<div class="sb-note">%s</div>' % e(d.get('results_note') or 'نتايج ماتشات الدوري المصري — من في الجول'))


def _sport_block(*keys):
    """بلوك من أحدث نشرة رياضة لكلمة مفتاحية معينة (كرة اليد، الطائرة، التنس...)."""
    eds = sorted(SPORTS.get('editions', []), key=lambda x: x.get('published', ''), reverse=True)
    if not eds:
        return ''
    ed = eds[0]
    for b in ed.get('blocks', []):
        h = b.get('h') or ''
        if any(k in h for k in keys):
            items = ''.join('<li>%s</li>' % e(x) for x in b.get('items', []))
            return ('<div class="hub__st-h">%s</div><ul class="hub__list">%s</ul>'
                    '<div class="sb-note">من نشرة %s — آخر تحديث</div>' % (e(h), items, _ar_digits(e(ed.get('date', '')))))
    return '<div class="sb-empty">مفيش بيانات منشورة عن اللعبة دي في النشرة الأخيرة.</div>'

def _today_cairo():
    try:
        return datetime.datetime.now(CAIRO).date().isoformat()
    except Exception:
        return datetime.date.today().isoformat()


def _arch_item(x):
    return ('<a class="arch" href="%s"><img src="%s" alt="%s" loading="lazy">'
            '<div><h3>%s</h3><time>%s</time><p>%s</p></div></a>' % (
                spath(x), img_for(x), e(x['title']), e(x['title']), e(x['date']), e(x['excerpt'])))


def sports_page():
    today = _today_cairo()
    eds = sorted(SPORTS.get('editions', []), key=lambda x: x.get('published', ''), reverse=True)
    for _e in eds:
        _e['_today'] = str(_e.get('published', ''))[:10] == today
    items = by_sec('sports')
    # مين أحدث: نشرة رياضة ولا خبر رياضي؟
    newest_ed = eds[0].get('published', '') if eds else ''
    newest_news = (items[0].get('iso') or items[0].get('published') or '') if items else ''
    lead_is_news = bool(newest_news) and (not newest_ed or newest_news > newest_ed)
    if lead_is_news:
        nx = items[0]
        badge = 'أحدث خبر رياضة' if str(nx.get('iso') or nx.get('published') or '')[:10] == today else 'آخر خبر رياضي'
        lead_html = ('<article class="nled nled--open"><div class="nled__head"><span class="nled__badge">%s</span>'
                     '<h3><a href="%s">%s</a></h3><time>%s</time></div>'
                     '<p class="nllead">%s</p>'
                     '<p><a class="nlmore" href="%s">اقرا الخبر كامل ←</a></p></article>') % (
            badge, spath(nx), e(nx['title']), e(nx['date']), e(nx['excerpt']), spath(nx))
        rest_eds = eds
    else:
        lead_html = _nl_edition(eds[0], lead=True) if eds else '<div class="empty">مفيش نشرات منشورة لسه.</div>'
        rest_eds = eds[1:]
    rest = ''.join(_nl_edition(x) for x in rest_eds) or '<p class="note">دي أول نشرة على الموقع — النشرات الجديدة هتتضاف هنا يوميًا.</p>'
    if items:
        news = '<div class="archive">' + ''.join(_arch_item(x) for x in items[:6]) + '</div>'
        news += '<p class="archmore"><a class="archlink" href="sports-news.html">كل أخبار الرياضة ←</a></p>'
    else:
        news = '<div class="empty">مفيش أخبار رياضة محلية منشورة حاليًا.</div>'
    egypt_table = _egypt_table_html()
    egypt_results = _egypt_results_html()
    results_block = ('<div class="hub__h">نتايج الدوري المصري (آخر ماتشات خلصت)</div>%s' % egypt_results) if egypt_results else ''
    basket_static = _sport_block('كرة السلة', 'السلة')
    hand_static = _sport_block('اليد')
    volley_static = _sport_block('الطائرة')
    tennis_static = _sport_block('التنس')
    body = f'''<h1 class="sr">الرياضة — نشرة الرياضة اليومية وأخبار الرياضة في عزبة زكي</h1>
<div class="hub" id="hub">
  <div class="hub__tabs" id="hub-tabs" role="tablist">
    <button type="button" class="hub__tab is-on" data-sport="football">{ic('ball')}كرة القدم</button>
    <button type="button" class="hub__tab" data-sport="basket">{ic('ball')}كرة السلة</button>
    <button type="button" class="hub__tab" data-sport="handball">{ic('ball')}كرة اليد</button>
    <button type="button" class="hub__tab" data-sport="volley">{ic('ball')}الكرة الطائرة</button>
    <button type="button" class="hub__tab" data-sport="tennis">{ic('ball')}التنس</button>
  </div>

  <div class="hub__panel" data-panel="football">
    <div class="hub__sub" id="fb-views">
      <button type="button" class="hub__sub-btn is-on" data-view="matches">الماتشات</button>
      <button type="button" class="hub__sub-btn" data-view="table">الترتيب</button>
    </div>
    <div id="fb-matches">
      <div class="sb-tabs sb-tabs--bar" id="sb-tabs" role="tablist"></div>
      <div class="sb">
        <div class="sb__head">
          <h2><i></i>ماتشات كورة القدم</h2>
        </div>
        <div class="sbr" id="sb-live" hidden></div>
        <div class="sb__stamp" id="sb-stamp">بنحمّل الماتشات…</div>
        <div id="sb-board"><div class="sb-empty">بنحمّل ماتشات النهاردة…</div></div>
        <div id="sb-upcoming" hidden></div>
        <div id="sb-finished" hidden>
          <div id="fb-finished"><div class="sb-empty">بنحمّل النتايج…</div></div>
        </div>
      </div>
      <div id="my-follows" class="myf" hidden></div>
    </div>
    <div id="fb-table" hidden>
      <div class="hub__chips" id="fb-leagues"></div>
      <div id="fb-standings">{egypt_table}</div>
      {results_block}
    </div>
  </div>

  <div class="hub__panel" data-panel="basket" hidden>
    <div class="hub__h">كرة السلة المصرية</div>
    <div class="hub__static">{basket_static}</div>
  </div>

  <div class="hub__panel" data-panel="handball" hidden>
    <div class="hub__h">كرة اليد — آخر الأخبار والنتايج</div>
    <div class="hub__static">{hand_static}</div>
  </div>

  <div class="hub__panel" data-panel="volley" hidden>
    <div class="hub__h">الكرة الطائرة — آخر الأخبار والنتايج</div>
    <div class="hub__static">{volley_static}</div>
  </div>

  <div class="hub__panel" data-panel="tennis" hidden>
    <div class="hub__h">التنس — آخر الأخبار</div>
    <div class="hub__static">{tennis_static}</div>
  </div>
</div>
<section class="panel">
  <div class="panel__head"><span>{ic('ball')}نشرة الرياضة اليومية</span></div>
  <p class="nlintro">كل يوم نشرة رياضية واحدة: نتايج وترتيب الدوري، ماتشات النهاردة، الدوريات الأوروبية، وباقي الألعاب والمحترفين — ومعاها الفيديو زي ما اتنشر على صفحة عزبة زكي. النشرة الجديدة بتظهر فوق تلقائيًا، والقديمة بتنزل في أرشيف النشرات تحت.</p>
  {lead_html}
</section>
<section class="panel">
  <div class="panel__head"><span>{ic('star')}أرشيف النشرات</span></div>
  {rest}
</section>
<section class="panel">
  <div class="panel__head"><span>{ic('ball')}أخبار الرياضة</span></div>
  {news}
</section>'''
    _sports_html = shell('الرياضة — نشرة الرياضة اليومية | عزبة زكي',
              'نشرة الرياضة اليومية: نتايج وترتيب الدوري المصري، ماتشات اليوم، الدوريات الأوروبية، السلة والألعاب الأخرى والمحترفين.',
              'sports', body)
    open(os.path.join(OUT, 'sports.html'), 'w', encoding='utf-8').write(
        _sports_html.replace('</body>',
                                                          '<script src="follow.js?v=%s" defer></script>\n</body>' % (FJSV)))

    _sitems = by_sec('sports')
    _sn_body = ('<h1 class="page__t">أخبار الرياضة</h1>'
                '<p class="note">كل أخبار الرياضة المنشورة على عزبة زكي — الأحدث الأول.</p>'
                + ('<div class="archive">' + ''.join(_arch_item(x) for x in _sitems) + '</div>'
                   if _sitems else '<div class="empty">مفيش أخبار رياضة منشورة حاليًا.</div>')
                + '<p class="archmore"><a class="archlink" href="sports.html">→ صفحة الرياضة والنشرة اليومية</a></p>')
    _sn_html = shell('أخبار الرياضة — أرشيف أخبار الرياضة | عزبة زكي',
                     'أرشيف أخبار الرياضة في عزبة زكي: كل الأخبار الرياضية المنشورة مرتبة من الأحدث للأقدم.',
                     'sports', '<section class="page">%s</section>' % _sn_body)
    open(os.path.join(OUT, 'sports-news.html'), 'w', encoding='utf-8').write(_sn_html)

    _follow_html = shell('إشعاراتي — عزبة زكي',
                        'تابع فرقك وماتشاتك على عزبة زكي: مواعيد الفريق الجاية، آخر نتايجه، وإشعارات ماتشاته.',
                        'sports',
                        '<section class="page"><h1 class="page__t">إشعاراتي</h1>'
                        '<div id="ezf-page"><p class="ezf__empty">بنحمّل متابعاتك…</p></div>'
                        '<div class="ez-notif"><h3>إشعارات الماتشات</h3>'
                        '<p>فعّل الإشعارات وهنبلّغك بأي جديد في ماتشات الفرق اللي بتتابعها: بداية الماتش، الأهداف، والنتيجة النهائية.</p>'
                        '<p class="ez-notif__hint">التنبيهات بتوصل في حدود دقيقة من الهدف أو بداية الماتش أو النهاية، في أوقات الماتشات.</p>'
                        '<p class="ez-notif__hint">إشعار الماتش بيفضل في شريط إشعارات التليفون وبيتحدّث لوحده مع كل جون، وآخر إشعار بيوصل بنتيجة الماتش النهائية.</p>'
                        '<p class="ez-notif__hint ez-notif__hint--ios">على الآيفون: محتاج آي أو إس ١٦.٤ أو أحدث، وتضيف الموقع للشاشة الرئيسية الأول (من سفاري: زرار المشاركة ← إضافة إلى الشاشة الرئيسية)، وبعد كده تفتحه من الأيقونة وتفعّل الإشعارات من هنا.</p>'
                        '<button type="button" id="ez-install-btn" hidden>ثبّت الموقع على شاشة التليفون</button>'
                        '<button type="button" id="ez-notif-btn">فعّل الإشعارات</button>'
                        '<p id="ez-notif-status" style="margin:8px 0 0"></p></div>'
                        '</section>')
    open(os.path.join(OUT, 'follow.html'), 'w', encoding='utf-8').write(
        _follow_html.replace('</body>',
                                                          '<script src="follow.js?v=%s" defer></script>\n</body>' % (FJSV)))

    _team_html = shell('صفحة الفريق — عزبة زكي',
                       'ماتشات ونتايج الفريق: المواعيد الجاية وآخر النتايج وكل ماتشات الفريق في مكان واحد.',
                       'sports',
                       '<section class="page"><div id="ezteam"><p class="ezf__empty">بنحمّل بيانات الفريق…</p></div></section>')
    open(os.path.join(OUT, 'team.html'), 'w', encoding='utf-8').write(
        _team_html.replace('</body>',
                                                      '<script src="follow.js?v=%s" defer></script>\n</body>' % (FJSV)))

    _match_html = shell('تفاصيل الماتش — عزبة زكي',
                        'تفاصيل ماتش كورة القدم: النتيجة، الدقيقة، الملعب، والتشكيل من بيانات إي إس بي إن وفيل جول.',
                        'sports',
                        '<section class="page"><div id="mp"><div class="mp__load">بنحمّل بيانات الماتش…</div></div></section>')
    open(os.path.join(OUT, 'match.html'), 'w', encoding='utf-8').write(
        _match_html.replace('</body>',
                                                        '<script src="follow.js?v=%s" defer></script>\n'
                            '<script src="match.js?v=%s" defer></script>\n</body>' % (FJSV, MJSV)))


# ---------------- build ----------------
GEN = ['index.html', 'about.html', 'contact.html', 'privacy.html', 'terms.html', 'archive.html', 'all-news.html', 'sports.html', 'sports-news.html', 'match.html', 'style.css']
for f in GEN:
    p = os.path.join(OUT, f)
    if os.path.exists(p):
        os.remove(p)
for f in os.listdir(OUT):
    if f.startswith(('news-', 'section-')) and f.endswith('.html'):
        os.remove(os.path.join(OUT, f))
css = os.path.join(ROOT, 'static3.css')
if os.path.exists(css):
    shutil.copy2(css, os.path.join(OUT, 'style.css'))

try:
    from PIL import Image as _PImg
    for _st in STORIES:
        if _st['cover'].startswith('poster-'):
            _p = os.path.join(OUT, _st['cover'])
            if os.path.exists(_p):
                _im = _PImg.open(_p); _w, _h = _im.size
                _ch = int(_w * 0.5625)
                _safe_h = _h - int(_h * 0.12)      # نسيب هامش تحت عشان سطر الفوتر ميقطعش
                # الكارت الجديد عنوانه في النص التحتاني، فالقص بيبدأ من 34% عشان العنوان يبان
                _ov = _st.get('slideTop')
                _top = int(_h * _ov) if _ov is not None else max(0, _safe_h - _ch)
                _top = max(0, min(_top, _h - _ch))
                _im.crop((0, _top, _w, _top + _ch)).resize((440, 330)).save(
                    os.path.join(OUT, 'thumb-' + _st['cover']), quality=88)
                _im.crop((0, _top, _w, _top + _ch)).resize((1080, 607)).save(
                    os.path.join(OUT, 'slide-' + _st['cover']), quality=86)
except Exception as _e:
    print('thumbs skipped:', _e)

home()
for slug, label, _ in SECS:
    if slug != 'sports':
        section_page(slug, label)

def weather_page():
    _wx_btn = ''
    if WXAUDIO_VER:
        _wx_btn = ('<button type="button" class="listen" data-audio="audio/weather-today.mp3?v=%s" '
                   'data-label="اسمع توقعات النهاردة" aria-pressed="false">' % WXAUDIO_VER) + ic('speaker') + '<span class="listen__dot"></span><span class="listen__txt">اسمع توقعات النهاردة</span></button>'
    body = f'''<h1 class="sr">الطقس في شربين وكفر الترعة الجديد والدقهلية ودمياط</h1>
<div class="wx" id="wx">
  {_wx_btn}
  <div class="wx__head">
    <h2>{ic('cloud')}الطقس دلوقتي</h2>
    <div class="wx__stamp">بيانات مباشرة من أوبن ميتيو — بتتحدّث كل ١٠ دقايق</div>
  </div>
  <div class="wx-error" id="wx-error" hidden></div>
  <div class="wx-hero" id="wx-now"><div class="sb-empty">بنحمّل حالة الطقس…</div></div>

  <div style="margin:14px 0 4px;padding:14px;border:1px solid #1e4a7a;border-radius:14px;background:rgba(13,42,74,.55)">
    <button type="button" id="wx-notif-btn" style="width:100%;padding:12px 14px;border:0;border-radius:10px;background:#d19a12;color:#1b1200;font-family:inherit;font-size:16px;font-weight:900;cursor:pointer">فعّل تنبيهات الطقس</button>
    <div id="wx-notif-state" style="margin-top:8px;font-size:13px;color:#cfe0f0;font-weight:600"></div>
  </div>

  <div class="hub__h">النهاردة وبكره</div>
  <div class="wx-tt" id="wx-tt"></div>
  <p class="wx-tt__note">كفر الترعة الجديد مش ليها محطة طقس مستقلة، فبناخد أقرب خلية (نفس خلية شربين) — ممكن الأرقام تطلع قريبة من شربين. الدقهلية على خلية وسط المحافظة.</p>

  <div class="hub__h">المناطق</div>
  <div class="wx-places" id="wx-places"></div>

  <button type="button" class="hub__h wx-vil__h" id="wx-vil-toggle" aria-expanded="false" aria-controls="wx-villages">
    قرى مركز شربين <span class="wx-vil__n" id="wx-vil-count"></span>
  </button>
  <div class="wx-places wx-vil" id="wx-villages" hidden></div>

  <div class="hub__h">الساعات الجاية (٢٤ ساعة)</div>
  <div class="wx-hourly" id="wx-hourly"></div>
  <div class="wx-legend">السطر الأخير: سرعة الرياح كم في الساعة · النسبة: احتمال المطر</div>

  <div class="hub__h">توقعات ٧ أيام</div>
  <div class="wx-daily" id="wx-daily"></div>

  <div class="hub__h">رادار الأمطار</div>
  <div class="wx-radar" id="wx-radar"></div>
  <div class="wx-radar__foot" id="wx-radar-time">بنحمّل الرادار…</div>
  <div class="wx-radar__note" id="wx-radar-fallback" hidden></div>
  <p class="wx-note">مصادر البيانات: أوبن ميتيو لتوقعات الطقس، ورادار رينفيو، وخريطة أوبن ستريت ماب. الأرقام بتتحدّث لحظيًا من المتصفح، ولو المصدر وقع مش بنعرض أرقام.</p>
</div>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" defer></script>
<script src="follow.js?v={FJSV}" defer></script>
<script src="weather.js?v={WJSV}" defer></script>'''
    open(os.path.join(OUT, 'weather.html'), 'w', encoding='utf-8').write(
        shell('الطقس — عزبة زكي', 'توقع الطقس النهاردة وبكره في شربين وكفر الترعة الجديد والمنصورة والدقهلية: حالة الجو، الحرارة، نسبة المطر، والرياح — وكل التوقعات ٧ أيام ورادار الأمطار.', 'weather', body))

weather_page()

def scoreboard_page():
    # صفحة المعاينة القديمة بقت تحويل لبلوك الجدول في صفحة الرياضة
    open(os.path.join(OUT, 'scoreboard.html'), 'w', encoding='utf-8').write(
        '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
        '<meta name="robots" content="noindex,follow">'
        '<meta http-equiv="refresh" content="0;url=sports.html#scoreboard">'
        '<link rel="canonical" href="' + SITE_BASE + 'sports.html#scoreboard">'
        '<title>جدول الماتشات المباشر — عزبة زكي</title></head><body>'
        '<p><a href="sports.html#scoreboard">جدول الماتشات المباشر — صفحة الرياضة</a></p></body></html>')

scoreboard_page()

sports_page()
for s in STORIES:
    story(s)

page('contact.html', 'تواصل — عزبة زكي', 'تواصل مع إدارة موقع عزبة زكي: ابعت خبر أو شكوى أو تصحيح من الفورم مباشرة.', 'contact', f"""<h1>تواصل</h1>
<div class="sendbox">
  <b>ابعت رسالتك لإدارة الموقع</b>
  <p class="note">اكتب اسمك ورسالتك، وهتوصل لإدارة الموقع على طول. لو كتبت رقم موبايلك، الرد ممكن يوصلك عليه، وكمان هيظهر لك هنا لو رجعت لنفس الصفحة بنفس المتصفح.</p>
  <label for="cName">الاسم</label>
  <input id="cName" type="text" placeholder="اسمك" autocomplete="name">
  <label for="cPhone">رقم الموبايل (اختياري)</label>
  <input id="cPhone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx">
  <label for="cSubject">الموضوع (اختياري)</label>
  <input id="cSubject" type="text" placeholder="خبر، شكوى، تصحيح…">
  <label for="cText">الرسالة</label>
  <textarea id="cText" rows="4" placeholder="اكتب رسالتك بالتفصيل"></textarea>
  <button class="btn" id="cSend" type="button">ابعت الرسالة</button>
  <div class="note" id="cMsg"></div>
</div>
<div id="cReplies"></div>
<script>
(function(){{
  var W='https://ezbet-push.yf41439.workers.dev';
  var AR='٠١٢٣٤٥٦٧٨٩';
  function ar(v){{return String(v==null?'':v).replace(/[0-9]/g,function(d){{return AR.charAt(+d)}})}}
  function when(iso){{try{{return new Date(iso).toLocaleString('ar-EG',{{timeZone:'Africa/Cairo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}}).replace(/\u200f/g,'')}}catch(e){{return ''}}}}
  function ids(){{try{{return JSON.parse(localStorage.getItem('ez_vmsgs')||'[]')}}catch(e){{return []}}}}
  function saveIds(a){{try{{localStorage.setItem('ez_vmsgs',JSON.stringify(a.slice(-30)))}}catch(e){{}}}}
  function showReplies(){{
    var list=ids(); if(!list.length) return;
    fetch(W+'/contact/mine',{{method:'POST',headers:{{'content-type':'application/json'}},body:JSON.stringify({{ids:list}})}})
      .then(function(r){{return r.json()}}).then(function(j){{
        if(!j||!j.ok||!j.msgs||!j.msgs.length) return;
        var box=document.getElementById('cReplies'); if(!box) return;
        var h='<h3>رسائلك وردود الإدارة</h3>';
        j.msgs.slice().reverse().forEach(function(m){{
          h+='<div class="sendbox" style="margin-bottom:10px"><b>رسالتك — '+when(m.at)+'</b><p>'+m.text.replace(/[<>]/g,'')+'</p>';
          if(m.replies&&m.replies.length){{ m.replies.forEach(function(rp){{ h+='<div style="margin-top:8px;background:#eef4ff;border:1px solid #d6e3f7;border-radius:10px;padding:8px 10px"><b>رد الإدارة — '+when(rp.at)+'</b><div>'+rp.text.replace(/[<>]/g,'')+'</div></div>'; }}); }}
          else h+='<div class="note">لسه مفيش رد — هنرد قريب.</div>';
          h+='</div>';
        }});
        box.innerHTML=h;
      }}).catch(function(){{}});
  }}
  document.getElementById('cSend').onclick=function(){{
    var g=function(i){{return document.getElementById(i)}};
    var name=(g('cName').value||'').trim(), phone=(g('cPhone').value||'').trim(), subj=(g('cSubject').value||'').trim(), text=(g('cText').value||'').trim();
    var msg=g('cMsg');
    if(name.length<2){{msg.textContent='اكتب اسمك الأول.';return;}}
    if(text.length<3){{msg.textContent='اكتب رسالتك الأول.';return;}}
    msg.textContent='بنبعت…';
    fetch(W+'/contact/send',{{method:'POST',headers:{{'content-type':'application/json'}},body:JSON.stringify({{name:name,phone:phone,subject:subj,text:text}})}})
      .then(function(r){{return r.json()}}).then(function(j){{
        if(j&&j.ok){{ var a=ids(); a.push(j.id); saveIds(a); msg.textContent='وصلت ✓ — هنرد عليك هنا أو على رقمك.'; g('cText').value=''; g('cSubject').value=''; showReplies(); }}
        else msg.textContent=(j&&j.error)||'الرسالة مبعتتش، جرّب تاني.';
      }}).catch(function(){{msg.textContent='مش قادر أوصل للسيرفر، جرّب تاني.';}});
  }};
  showReplies();
}})();
</script>
<div class="sendbox">
  <b>أو ابعت من ماسنجر الصفحة</b>
  <p class="note">لو عندك صور أو فيديو، ماسنجر أسهل.</p>
  <a class="btn" href="{MSG}" target="_blank" rel="noopener">افتح ماسنجر الصفحة</a>
</div>
<h3>إيه اللي يتبعت مع الخبر؟</h3>
<ul>
  <li><b>إيه اللي حصل</b> في سطرين واضحين.</li>
  <li><b>فين وامتى</b> — اسم المكان بالتفصيل والتاريخ، ولو في وقت تقريبي اكتبه.</li>
  <li><b>صور أو فيديو</b> لو موجودة، وبالأخص صورة بتوضح المكان.</li>
  <li><b>طريقة تواصل معاك</b> لو محتاجين نتأكد من تفصيلة، ولو مش عايز اسمك يتذكر اكتب ده صريح.</li>
</ul>
<h3>الشكاوى والخدمات</h3>
<p>لو الشكوى عن مرفق أو خدمة (مياه، صرف، إنارة، نظافة، خبز، مواصلات)، اكتب مكان الشكوى بالتفصيل وابعت صورة، وقولنا اتبعتت لجهة رسمية ولا لأ.</p>
<h3>التصحيحات</h3>
<p>لو في خبر فيه غلط، ابعت لينك الصفحة والتصحيح. بنراجع وبصحّح، وبنكتب تصحيح واضح لو الغلط كان في رقم أو اسم.</p>
<h3>الإعلانات والتعاون</h3>
<p>الأسعار والمساحات الإعلانية على الصفحة والموقع بتتفق من خلال ماسنجر الصفحة. النشر التحريري مجاني — مفيش مقابل مادي مقابل نشر خبر.</p>
<p>صفحة فيسبوك: <a href="{FB}" target="_blank" rel="noopener">صفحة عزبة زكي</a></p>""")

page('about.html', 'من نحن — عزبة زكي', 'مين بيقف ورا موقع عزبة زكي، وإيه اللي بننشره وإزاي بنتحقق منه.', 'about', f"""<h1>من نحن</h1>
<p>«عزبة زكي» صفحة إخبارية مجتمعية لأهل عزبة زكي، التابعة لقرية كفر الترعة الجديد، مركز شربين، محافظة الدقهلية. شعارنا «صوت أهل العزبة»، والموقع ده هو النسخة الإلكترونية اللي بتجمع كل اللي بيتنشر على الصفحة في مكان واحد مرتب بالأقسام.</p>
<h3>بننشر إيه؟</h3>
<ul>
  <li><b>أخبار العزبة:</b> كل اللي يخص كفر الترعة الجديد وعزبة زكي — خدمات، مياه، صرف، إنارة، نظافة، طرق.</li>
  <li><b>أخبار شربين:</b> المركز ومشروعاته وقراراته وأسعاره ومواصلاته.</li>
  <li><b>أخبار الدقهلية:</b> القرارات والأحداث اللي بتأثر على أهلنا في المحافظة.</li>
  <li><b>الحوادث:</b> اللي بيحصل على الطرق وداخل المراكز، بصياغة محترمة ومن غير أسماء ضحايا.</li>
  <li><b>الرياضة والمنوعات:</b> نتايج وميداليات ومناسبات وتهاني أهل البلد.</li>
</ul>
<h3>إزاي بنشتغل؟</h3>
<p>كل خبر على الموقع بيبقى منشور الأول على صفحة فيسبوك، ومكتوب معاه مصدره وتاريخه. الأرقام والتصريحات بتتاخد من مصادرها المعلنة، والرقم اللي لسه مش رسمي بنكتبه صريح إنه «بحسب ما يتم تداوله». مفيش أسماء ضحايا ولا اتهامات لأشخاص، ومفيش أخبار سياسية — الصفحة مش بتشتغل في السياسة.</p>
<p>لو حصل غلط بنصحّحه ونكتب التصحيح. ولو في خبر مش منشور على الصفحة مش هتلاقيه هنا.</p>
<h3>مين اللي بيديرها؟</h3>
<p>شباب من أهل العزبة بيديروا الصفحة والموقع تطوّعًا، بهدف إن الخبر يوصل لأهل البلد بسرعة وبدون مبالغة. الصفحة والموقع مش تابعين لأي جهة حكومية أو حزبية، وكل ما ينشر هو مسؤولية فريق التحرير.</p>
<h3>تواصل معانا</h3>
<p>ابعت خبرك أو شكوتك من <a href="{MSG}" target="_blank" rel="noopener">ماسنجر الصفحة</a>، أو تابعنا على <a href="{FB}" target="_blank" rel="noopener">فيسبوك</a>.</p>""")

page('privacy.html', 'سياسة الخصوصية — عزبة زكي', 'سياسة الخصوصية: الكوكيز، إعلانات الطرف الثالث من جوجل، والخدمات الخارجية على موقع عزبة زكي.', '', """<h1>سياسة الخصوصية</h1>
<p class="note">آخر تحديث: ١٤ ديسمبر ٢٠٢٦</p>
<p>الموقع ده هو الموقع الإخباري لصفحة «عزبة زكي» على فيسبوك، وبيعرض الأخبار اللي بتتنشر على الصفحة في صفحات ثابتة. السياسة دي بتوضح إيه البيانات اللي بتتجمع لما تزور الموقع، وإزاي بتُستخدم.</p>
<h3>إيه اللي بنجمعه</h3>
<ul>
  <li>الموقع مش فيه تسجيل دخول ولا حسابات ولا فورمات، فمش بنطلب منك اسم ولا إيميل ولا رقم تليفون.</li>
  <li>زي أي موقع على الإنترنت، سيرفر الاستضافة بيسجّل بيانات تقنية أساسية زي عنوان الآي بي ونوع المتصفح لأغراض الأمان وتشغيل الخدمة.</li>
  <li>مفيش عندنا قاعدة بيانات للزوار، ومفيش أداة تحليلات بتتبعك شخصيًا.</li>
</ul>
<h3>الكوكيز وإعلانات الطرف الثالث</h3>
<p>الموقع بيستخدم كوكيز ضرورية لتشغيل الصفحات. ولما تظهر إعلانات على الموقع، مزوّدو الإعلانات من طرف ثالث — ومنهم جوجل — بيستخدموا كوكيز لعرض إعلانات ليك.</p>
<ul>
  <li>جوجل كمزوّد إعلانات من طرف ثالث بيستخدم كوكيز لعرض إعلانات على الموقع ده ومواقع تانية، بناءً على زيارتك السابقة للموقع ده أو مواقع تانية على الإنترنت.</li>
  <li>استخدام جوجل لكوكيز الإعلانات بيمكّنها هي وشركائها من عرض إعلانات للمستخدمين بناءً على زيارتهم للموقع ده و/أو مواقع تانية.</li>
  <li>مزوّدون آخرون من طرف ثالث ممكن كمان يستخدموا كوكيز أو إشارات ويب لعرض إعلانات وقياس أدائها، وده بيحصل تحت سياساتهم هم مش سياساتنا.</li>
  <li>تقدر توقف الإعلانات المخصصة من إعدادات إعلانات جوجل على <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener nofollow">صفحة إعدادات إعلانات جوجل</a>، أو توقف كوكيز بعض المزوّدين التانيين من <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener nofollow">صفحة اختيارات الإعلانات</a>. إيقاف الإعلانات المخصصة مش بيمنع ظهور الإعلانات، بس بيخليها أقل ارتباطًا باهتماماتك.</li>
  <li>سياسة إعلانات جوجل: <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener nofollow">تفاصيل سياسة إعلانات جوجل</a></li>
  <li>وسياسة جوجل لاستخدام البيانات في المواقع والشركاء: <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener nofollow">تفاصيل سياسة استخدام البيانات</a></li>
</ul>
<h3>خدمات خارجية بيحمّلها المتصفح</h3>
<ul>
  <li>خطوط جوجل لعرض الخطوط العربية.</li>
  <li>خدمة أوبن ميتيو لبيانات الطقس في الشريط العلوي؛ المتصفح بيطلبها مباشرة فبيبان لها عنوان الآي بي بتاعك.</li>
  <li>لو ضغطت على لينك فيسبوك أو ماسنجر، بتنتقل لموقع فيسبوك وسياسة الخصوصية بتاعتهم هي اللي بتطبق هناك.</li>
</ul>
<h3>الأطفال</h3>
<p>الموقع مش موجّه للأطفال تحت ١٣ سنة، ومش بنجمع بياناتهم عن قصد.</p>
<h3>حقوقك والتعديلات</h3>
<p>لو عندك سؤال عن الخصوصية أو عن محتوى منشور، كلّمنا من صفحة فيسبوك. وأي تعديل على السياسة دي بيتنشر على الصفحة دي بتاريخ جديد.</p>""")

_arch_list = ARCHIVE if ARCHIVE else STORIES
_arch_intro = ('الأخبار الأقدم من أسبوع بتتنقل هنا، عشان الصفحة الرئيسية تفضل فيها الأخبار الجديدة بس.'
               if ARCHIVE else
               'كل الأخبار المنشورة على الموقع لحد دلوقتي — والأخبار الأقدم من أسبوع بتتنقل هنا أوتوماتيك.')
_arch_rows = ''.join(
    f'<li><a href="news-{x["id"]}.html">{e(x["title"])}</a> <span class="archd">{e(_full_dt(x))} · {e(SEC_LABEL[x["section"]])}</span></li>'
    for x in _arch_list) or '<li>مفيش أخبار منشورة لسه.</li>'
page('archive.html', 'الأرشيف — عزبة زكي', 'أرشيف أخبار موقع عزبة زكي الأقدم من أسبوع.', '', f'''<h1>الأرشيف</h1>
<p>{_arch_intro}</p>
<ul class="archlist">{_arch_rows}</ul>''')

def _arn(n):
    return str(n).translate(str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩'))


_all_rows = ''.join(
    f'<li><a href="news-{x["id"]}.html">{e(x["title"])}</a> <span class="archd">{e(_full_dt(x))} · {e(SEC_LABEL[x["section"]])}</span></li>'
    for x in STORIES) or '<li>مفيش أخبار منشورة لسه.</li>'
page('all-news.html', 'كل الأخبار — عزبة زكي',
     'كل أخبار موقع عزبة زكي من الأحدث للأقدم في صفحة واحدة.',
     '', f'''<h1>كل الأخبار</h1>
<p class="note">كل الأخبار المنشورة على الموقع — من الأحدث للأقدم ({_arn(len(STORIES))} خبر). <a href="index.html">الرجوع للصفحة الرئيسية</a></p>
<ul class="archlist">{_all_rows}</ul>''')

page('notifications.html', 'تفعيل الإشعارات — عزبة زكي',
     'خطوات تفعيل إشعارات موقع عزبة زكي بالصور على الآيفون (سفاري) والأندرويد (كروم).', '', """<h1>تفعيل الإشعارات</h1>
<p class="note">اختار نوع موبايلك، وهتلاقي الخطوات بالصور خطوة بخطوة.</p>
<div class="ngt__pick">
  <button type="button" class="ngt__btn" data-dev="ios" aria-pressed="false">آيفون</button>
  <button type="button" class="ngt__btn" data-dev="android" aria-pressed="false">أندرويد</button>
</div>
<div class="ngt__guide" id="ngt-ios" hidden>
  <h3>آيفون — سفاري</h3>
  <button type="button" class="ngt__zoom" aria-label="تكبير الصورة">
    <img src="guide-notif-ios-071f625d.webp" alt="خطوات تفعيل الإشعارات على الآيفون من سفاري" width="1140" height="6040" loading="lazy">
  </button>
  <p class="ngt__note">لو الإشعارات كانت مرفوضة قبل كده: الإعدادات ← الإشعارات ← سفاري ← الإشعارات ← السماح. والإشعارات بتشتغل بعد ما تضيف الموقع للشاشة الرئيسية.</p>
</div>
<div class="ngt__guide" id="ngt-android" hidden>
  <h3>أندرويد — كروم</h3>
  <p class="ngt__warn">على الأندرويد لازم تثبّت الموقع الأول من قائمة كروم (التلات نقط) ← «التثبيت وإنشاء اختصار»، وتفتحه من الأيقونة اللي بتظهر على الشاشة الرئيسية. الخطوات بالصور تحت.</p>
  <button type="button" class="ngt__zoom" aria-label="تكبير الصورة">
    <img src="guide-notif-android-40547c17.webp" alt="خطوات تثبيت الموقع وتفعيل الإشعارات على الأندرويد من كروم" width="1140" height="7226" loading="lazy">
  </button>
  <p class="ngt__note">لو مفيش رسالة ظهرت من المتصفح: دوس على علامة القفل اللي جنب عنوان الموقع ← الإذارات ← السماح، وبعدها اعمل تحديث للصفحة.</p>
</div>
<div class="ngt__lb" id="ngt-lb" hidden><span class="ngt__lbx" aria-hidden="true">×</span></div>
<script>
(function () {
  var KEY = 'eznotif:guide';
  var guides = { ios: document.getElementById('ngt-ios'), android: document.getElementById('ngt-android') };
  var btns = [].slice.call(document.querySelectorAll('.ngt__btn'));
  function show(dev, save) {
    if (!guides[dev]) return;
    for (var k in guides) { if (guides.hasOwnProperty(k)) guides[k].hidden = (k !== dev); }
    btns.forEach(function (b) {
      var on = b.getAttribute('data-dev') === dev;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (save) { try { localStorage.setItem(KEY, dev); } catch (e) {} }
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () { show(b.getAttribute('data-dev'), true); });
  });
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved) show(saved, false);
  var lb = document.getElementById('ngt-lb');
  document.addEventListener('click', function (e) {
    var z = e.target.closest ? e.target.closest('.ngt__zoom') : null;
    if (z && lb) {
      e.preventDefault();
      var img = z.querySelector('img');
      lb.innerHTML = '<span class="ngt__lbx" aria-hidden="true">×</span>';
      var big = document.createElement('img');
      big.src = img.getAttribute('src');
      big.alt = img.getAttribute('alt') || '';
      lb.appendChild(big);
      lb.hidden = false;
      return;
    }
    if (lb && !lb.hidden) { lb.hidden = true; lb.innerHTML = '<span class="ngt__lbx" aria-hidden="true">×</span>'; }
  });
})();
</script>""")

page('terms.html', 'شروط الاستخدام — عزبة زكي', 'شروط استخدام موقع عزبة زكي: المحتوى، الملكية، الاستخدام المسموح، والمسؤولية.', '', """<h1>شروط الاستخدام</h1>
<p class="note">آخر تحديث: ١٤ ديسمبر ٢٠٢٦</p>
<p>باستخدامك الموقع ده، إنت موافق على الشروط دي. لو مش موافق، من فضلك متستخدمش الموقع.</p>
<h3>المحتوى</h3>
<ul>
  <li>المحتوى المنشور هنا هو نفس المحتوى المنشور على صفحة «عزبة زكي» على فيسبوك، ومكتوب مع كل خبر مصدره وتاريخه.</li>
  <li>الصور المنشورة هي صور الصفحة أو صور المصادر المذكورة مع الخبر.</li>
  <li>الموقع مش بيقدّم أخبار لحظية، وآخر تحديث مكتوب في آخر كل صفحة.</li>
  <li>الأرقام والتصريحات منسوبة لمصادرها؛ والرقم غير الرسمي بيتبيّن إنه غير مؤكد.</li>
</ul>
<h3>الاستخدام المسموح</h3>
<ul>
  <li>تقدر تقرا وتشارك لينكات الصفحات على السوشيال ميديا بحرية.</li>
  <li>ممنوع إعادة نشر المحتوى كامل بشكل آلي أو جماعي على موقع تاني، أو استخدامه تجاريًا، من غير إذن مكتوب من الصفحة.</li>
  <li>ممنوع استخدام الموقع في أي غرض غير قانوني أو مضلل.</li>
</ul>
<h3>المسؤولية</h3>
<p>بنبذل جهدنا في دقة المعلومة، بس الموقع بيُعرض «كما هو». القرارات اللي بتاخدها بناءً على المحتوى مسؤوليتك، والجهات الرسمية هي المرجع في المعلومات الرسمية.</p>
<h3>الإعلانات</h3>
<p>الموقع ممكن يعرض إعلانات من شبكات إعلانية خارجية. المحتوى الإعلاني مسؤولية المعلن، ووجود إعلان مش معناه تأييد من الصفحة للمُعلن أو لمنتجه.</p>
<h3>تعديلات</h3>
<p>ممكن نعدّل الشروط دي في أي وقت، والتعديل بيسري من تاريخ نشره على الصفحة دي.</p>
<h3>التواصل</h3>
<p>لأي استفسار عن الشروط أو المحتوى، كلّمنا من صفحة فيسبوك.</p>""")

print(sorted(os.listdir(OUT)))


# ---------------- SEO pass ----------------
BASE = 'https://ezbet-zaki.github.io/'
_AR_MONTHS = {'يناير':1,'فبراير':2,'مارس':3,'أبريل':4,'ابريل':4,'مايو':5,'يونيو':6,'يوليو':7,
              'أغسطس':8,'اغسطس':8,'سبتمبر':9,'أكتوبر':10,'اكتوبر':10,'نوفمبر':11,'ديسمبر':12}

def _iso_date(txt):
    import re as _re
    t = str(txt).translate(str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789'))
    m = _re.search(r'(\d{1,2})\s*([^\s]+)\s*(\d{4})', t)
    if m and m.group(2) in _AR_MONTHS:
        return '%04d-%02d-%02d' % (int(m.group(3)), _AR_MONTHS[m.group(2)], int(m.group(1)))
    return None

_BY_ID = {x['id']: x for x in STORIES}
# الملفات بتتسمى بالسلاج لو موجود، وإلا بالـ id — الخريطة دي بتغطي الحالتين
_BY_FILE = {(x.get('slug') or x['id']): x for x in STORIES}

def seo_pass():
    import re as _re, json as _json, datetime as _dt
    pages = []
    for f in sorted(os.listdir(OUT)):
        if not f.endswith('.html'):
            continue
        if f in ('google9f460c06835c62b7.html', 'scoreboard.html', 'match.html'):   # تحقق جوجل + صفحات مش للفهرسة
            continue
            continue
        fp = os.path.join(OUT, f)
        h = open(fp, encoding='utf-8').read()
        # صفحات noindex أو صفحات تحويل قديمة مينفعش تدخل خريطة الموقع:
        # جوجل بيعتبرها تناقض (الخريطة بتقول افهرسني والصفحة بتقول متفهرسنيش)
        if 'content="noindex' in h or 'http-equiv="refresh"' in h:
            continue
        url = BASE + ('' if f == 'index.html' else f)
        pages.append((url, f))
        h = h.replace('<meta property="og:url" content="https://ezbet-zaki.github.io/">',
                      '<link rel="canonical" href="%s">\n<meta property="og:url" content="%s">' % (url, url))
        ld = None
        if f.startswith('news-'):
            st = _BY_FILE.get(f[5:-5])
            if st:
                h = h.replace('<meta property="og:type" content="website">',
                              '<meta property="og:type" content="article">')
                ld = {'@context': 'https://schema.org', '@type': 'NewsArticle',
                      'headline': st['title'], 'description': st['excerpt'],
                      'image': [BASE + st['cover']], 'inLanguage': 'ar', 'isAccessibleForFree': True,
                      'mainEntityOfPage': {'@type': 'WebPage', '@id': url},
                      'author': {'@type': 'Organization', 'name': 'عزبة زكي'},
                      'publisher': {'@type': 'Organization', 'name': 'عزبة زكي',
                                    'logo': {'@type': 'ImageObject', 'url': BASE + 'logo.png'}}}
                d = _iso_date(st.get('date'))
                if d:
                    ld['datePublished'] = d
                    ld['dateModified'] = d
                ups = st.get('updates') or []
                _isos = [u.get('iso') for u in ups if u.get('iso')]
                if _isos:
                    ld['dateModified'] = max(_isos)
                _ci = (st.get('correction') or {}).get('iso')
                if _ci and (_ci > str(ld.get('dateModified', ''))):
                    ld['dateModified'] = _ci
                sec_label = SEC_LABEL.get(st.get('section'), '')
                if sec_label:
                    ld['articleSection'] = sec_label
                _kw = [sec_label, 'عزبة زكي', 'كفر الترعة الجديد', 'مركز شربين']
                for _pl in ('ميت غمر', 'المنصورة', 'دمياط', 'دكرنس', 'السنبلاوين', 'منية النصر', 'طلخا',
                            'بلقاس', 'شربين', 'كوم النور', 'سمبو'):
                    if _pl in (st['title'] + ' ' + st.get('excerpt', '')):
                        _kw.append(_pl)
                ld['keywords'] = '، '.join([k for k in _kw if k])
                bc = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
                    {'@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': BASE}]}
                if sec_label:
                    sec_href = 'sports.html' if st.get('section') == 'sports' else 'section-%s.html' % st.get('section')
                    bc['itemListElement'].append({'@type': 'ListItem', 'position': 2, 'name': sec_label,
                                                  'item': BASE + sec_href})
                bc['itemListElement'].append({'@type': 'ListItem', 'position': len(bc['itemListElement']) + 1,
                                              'name': st['title'], 'item': url})
                ld = [ld, bc]
        elif f == 'index.html':
            ld = [{'@context': 'https://schema.org', '@type': 'WebSite', 'name': 'عزبة زكي',
                   'alternateName': SITE_ALT, 'url': BASE, 'inLanguage': 'ar',
                   'description': 'أخبار عزبة زكي وكفر الترعة الجديد ومركز شربين ومحافظة الدقهلية.'},
                  {'@context': 'https://schema.org', '@type': 'NewsMediaOrganization', 'name': 'عزبة زكي',
                   'url': BASE, 'logo': {'@type': 'ImageObject', 'url': BASE + 'logo.png',
                                         'width': 512, 'height': 512},
                   'description': 'موقع إخباري محلي لعزبة زكي وكفر الترعة الجديد ومركز شربين ومحافظة الدقهلية.',
                   'areaServed': {'@type': 'AdministrativeArea', 'name': 'مركز شربين، الدقهلية، مصر'},
                   'inLanguage': 'ar'}]
        if ld:
            blocks = ld if isinstance(ld, list) else [ld]
            inj = ''.join('<script type="application/ld+json">%s</script>\n' % _json.dumps(b, ensure_ascii=False)
                          for b in blocks)
            h = h.replace('</head>', inj + '</head>')
        open(fp, 'w', encoding='utf-8').write(h)
    today = _dt.date.today().isoformat()
    dates = [d for d in (_iso_date(s.get('date')) for s in STORIES) if d]
    newest = max(dates) if dates else today
    from urllib.parse import quote as _q
    def _loc(u):
        # لازم يكون اللينك مُرمَّز (percent-encoded): الحروف العربية الخام بتخلي جوجل
        # يقول «تعذّرت قراءة خريطة الموقع». الرموز الموجودة أصلاً (%) بنسيبها زي ما هي.
        return _q(u, safe=':/?#[]@!$()*+,;=%~')

    # lastmod لازم يكون W3C Datetime: يا تاريخ لوحده، يا تاريخ + ساعة + منطقة زمنية إجباريًا.
    # بنستخدم وقت النشر الحقيقي للمقالات، ووقت آخر كوميت للصفحات الثابتة (تحقق فعلي).
    _tz = _dt.datetime.now().astimezone().tzinfo

    def _w3c(v, fallback=None):
        try:
            dv = _dt.datetime.fromisoformat(str(v))
            if dv.tzinfo is None:
                dv = dv.replace(tzinfo=_tz)
            return dv.isoformat()
        except Exception:
            return fallback or today

    _git_lm = {}

    def _git_iso(f):
        # تاريخ أول إضافة للملف مش آخر كوميت: الصفحات الثابتة بتتبني من جديد كل مرة،
        # فلو خدنا آخر كوميت هيبقى lastmod بيتغير كل يوم وده بيخلي جوجل يتجاهله.
        if f not in _git_lm:
            try:
                out = _sp.run(['git', 'log', '--diff-filter=A', '--format=%cI', '--', f], cwd=ROOT,
                              capture_output=True, text=True).stdout.strip().splitlines()
                _git_lm[f] = out[-1] if out else ''
            except Exception:
                _git_lm[f] = ''
        return _git_lm[f]

    _pub = [_w3c(s.get('published') or s.get('date')) for s in STORIES]
    _pub = [p for p in _pub if p]
    newest_full = max(_pub) if _pub else today
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
          ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
    for url, f in pages:
        lm = None
        if f.startswith('news-'):
            st = _BY_FILE.get(f[5:-5])
            if st:
                lm = _w3c(st.get('published') or st.get('date'))
        if not lm and f in ('index.html', 'sports.html', 'match.html', 'weather.html', 'follow.html'):
            lm = newest_full
        if not lm and f.startswith('section-'):
            lm = newest_full
        if not lm:
            lm = _git_iso(f) or today
        _img = ''
        if f.startswith('news-'):
            _st3 = _BY_FILE.get(f[5:-5])
            _cf = (_st3 or {}).get('cover') or ''
            if _cf and os.path.exists(os.path.join(OUT, _cf)):
                _img = ('\n    <image:image><image:loc>%s</image:loc>'
                        '<image:title>%s</image:title></image:image>'
                        % (_loc(BASE + _cf), (str(_st3.get('title') or '').replace('&', '&amp;')
                                              .replace('<', '&lt;').replace('>', '&gt;'))))
        sm.append('  <url><loc>%s</loc><lastmod>%s</lastmod>%s</url>' % (_loc(url), lm, _img))
    sm.append('</urlset>')
    open(os.path.join(OUT, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(sm) + '\n')

    # فهرس الخرائط: ملف واحد بيشاور على الخريطتين — أسهل في الإرسال وأوثق عند جوجل
    _today_iso = _dt.datetime.now().astimezone().strftime('%Y-%m-%dT%H:%M:%S+02:00')
    _smx = ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            '  <sitemap><loc>%ssitemap.xml</loc><lastmod>%s</lastmod></sitemap>\n'
            '  <sitemap><loc>%snews-sitemap.xml</loc><lastmod>%s</lastmod></sitemap>\n'
            '</sitemapindex>\n' % (SITE_BASE, _today_iso, SITE_BASE, _today_iso))
    open(os.path.join(OUT, 'sitemap_index.xml'), 'w', encoding='utf-8').write(_smx)

    # خلاصة RSS — بتساعد جوجل والقرّاء على اكتشاف الأخبار الجديدة
    try:
        import email.utils as _eu
        def _x(t):
            return (str(t or '').replace('&', '&amp;').replace('<', '&lt;')
                    .replace('>', '&gt;').replace('"', '&quot;'))
        _items = []
        for _s in STORIES[:30]:
            _link = SITE_BASE + spath(_s)
            _iso = _s.get('published') or ''
            try:
                _dtf = _dt.datetime.fromisoformat(str(_iso))
                if _dtf.tzinfo is None:
                    _dtf = _dtf.replace(tzinfo=CAIRO)
                _pub = _eu.format_datetime(_dtf)
            except Exception:
                _pub = ''
            _items.append('  <item>\n    <title>%s</title>\n    <link>%s</link>\n'
                          '    <guid isPermaLink="true">%s</guid>\n    <pubDate>%s</pubDate>\n'
                          '    <description>%s</description>\n  </item>'
                          % (_x(_s['title']), _x(_link), _x(_link), _pub, _x(_s.get('excerpt', ''))))
        _feed = ('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n'
                 '  <title>عزبة زكي — الموقع الإخباري</title>\n  <link>%s</link>\n'
                 '  <description>أخبار عزبة زكي وكفر الترعة الجديد ومركز شربين ومحافظة الدقهلية</description>\n'
                 '  <language>ar</language>\n  <atom:link href="%sfeed.xml" rel="self" type="application/rss+xml"/>\n'
                 '%s\n</channel>\n</rss>\n' % (SITE_BASE, SITE_BASE, '\n'.join(_items)))
        open(os.path.join(OUT, 'feed.xml'), 'w', encoding='utf-8').write(_feed)
        print('feed.xml:', len(_items), 'items')
    except Exception as _fe:
        print('feed failed:', _fe)
    # خرائط أخبار جوجل: آخر 48 ساعة بس (الحد الرسمي لخرائط أخبار جوجل)
    _now = _dt.datetime.now().astimezone()
    ns = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
          'xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">']
    _n = 0
    for st in STORIES:
        if _n >= 1000:
            break
        iso = st.get('published') or _iso_date(st.get('date'))
        try:
            dtv = _dt.datetime.fromisoformat(str(iso))
            if dtv.tzinfo is None:
                dtv = dtv.replace(tzinfo=_now.tzinfo)
        except Exception:
            continue
        if (_now - dtv).total_seconds() > 48 * 3600:
            continue
        ns.append('  <url><loc>%s</loc><news:news>'
                  '<news:publication><news:name>عزبة زكي</news:name><news:language>ar</news:language></news:publication>'
                  '<news:publication_date>%s</news:publication_date>'
                  '<news:title>%s</news:title></news:news></url>'
                  % (_loc(BASE + spath(st)), dtv.isoformat(), st['title'].replace('&', '&amp;').replace('<', '&lt;')))
        _n += 1
    ns.append('</urlset>')
    open(os.path.join(OUT, 'news-sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(ns) + '\n')
    # نسخة بمسار جديد بتاريخ النهاردة — عشان جوجل يعمل محاولة جلب جديدة من غير حالة قديمة
    _stamp = _dt.datetime.now(CAIRO).strftime('%Y-%m-%d')
    try:
        _mapdir = os.path.join(OUT, 'maps')
        os.makedirs(_mapdir, exist_ok=True)
        for _f in os.listdir(_mapdir):
            if _f.endswith('.xml') and _stamp not in _f:
                try:
                    os.remove(os.path.join(_mapdir, _f))
                except Exception:
                    pass
        open(os.path.join(_mapdir, 'site-%s.xml' % _stamp), 'w', encoding='utf-8').write('\n'.join(sm) + '\n')
        open(os.path.join(_mapdir, 'news-%s.xml' % _stamp), 'w', encoding='utf-8').write('\n'.join(ns) + '\n')
        # خريطة صغيرة ١٠ روابط — نسخة تشخيصية للفهرسة
        _mini = ['<?xml version="1.0" encoding="UTF-8"?>',
                 '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
        for _u in ([BASE, BASE + 'all-news.html', BASE + 'weather.html', BASE + 'sports.html']
                   + [_loc(BASE + spath(_st)) for _st in STORIES[:6]]):
            _mini.append('  <url><loc>%s</loc></url>' % _u)
        _mini.append('</urlset>')
        open(os.path.join(_mapdir, 'mini-%s.xml' % _stamp), 'w', encoding='utf-8').write('\n'.join(_mini) + '\n')
        # نفس الخريطة على مسار ثابت (مش بتاريخ) عشان يفضل شغّال بعد ما التاريخ يتغيّر
        open(os.path.join(_mapdir, 'mini.xml'), 'w', encoding='utf-8').write('\n'.join(_mini) + '\n')
        print('maps/: site-%s.xml و news-%s.xml' % (_stamp, _stamp))
    except Exception as _me:
        print('maps copy failed:', _me)
        _stamp = '' 
    print('news-sitemap:', _n)
    # حرس: أي حرف غير ASCII جوّه <loc> بيرجّع «تعذّرت قراءة خريطة الموقع» في Search Console
    for _f in ('sitemap.xml', 'news-sitemap.xml'):
        _txt = open(os.path.join(OUT, _f), encoding='utf-8').read()
        _bad = [l for l in re.findall(r'<loc>([^<]*)</loc>', _txt) if any(ord(c) > 127 for c in l)]
        if _bad:
            print('!!! تحذير: %d لينك غير مُرمَّز في %s — مثال: %s' % (len(_bad), _f, _bad[0]))
        else:
            print('sitemap guard: %s سليم (%d لينك، كله ASCII)' % (_f, len(re.findall(r'<loc>', _txt))))
    open(os.path.join(OUT, 'robots.txt'), 'w', encoding='utf-8').write(
        ('User-agent: *\nAllow: /\nDisallow: /%s\n\n'
         'Sitemap: %ssitemap.xml\nSitemap: %snews-sitemap.xml\nSitemap: %ssitemap_index.xml\n'
         + (('Sitemap: %smaps/site-%s.xml\nSitemap: %smaps/news-%s.xml\n' % (BASE, _stamp, BASE, _stamp)) if _stamp else ''))
        % (ADMIN_PAGE, BASE, BASE, BASE))
    _ads_txt = os.path.join(OUT, 'ads.txt')
    if ADSENSE_CLIENT:
        open(_ads_txt, 'w', encoding='utf-8').write(
            'google.com, %s, DIRECT, f08c47fec0942fa0\n' % ADSENSE_CLIENT.replace('ca-', ''))
        print('ads.txt written')
    elif os.path.exists(_ads_txt):
        os.remove(_ads_txt)
    # --- هوية الموقع للبحث والمتصفحات: manifest + CNAME جاهز لدومين خاص ---
    _json.dump({'name': 'عزبة زكي — الموقع الإخباري', 'short_name': 'عزبة زكي',
                'description': 'أخبار عزبة زكي وكفر الترعة الجديد ومركز شربين ومحافظة الدقهلية.',
                'lang': 'ar', 'dir': 'rtl', 'start_url': './', 'scope': './', 'display': 'standalone',
                'background_color': '#001a3f', 'theme_color': '#001a3f',
                'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
                          {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
                          {'src': 'icon-512-maskable.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]},
               open(os.path.join(OUT, 'site.webmanifest'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    _cn = os.path.join(OUT, 'CNAME')
    if not os.path.exists(_cn):
        open(_cn, 'w', encoding='utf-8').write('')
    print('seo: %d pages' % len(pages))

seo_pass()

# section-sports.html القديم بقى صفحة تحويل لصفحة الرياضة الجديدة (مش في sitemap)
open(os.path.join(OUT, 'section-sports.html'), 'w', encoding='utf-8').write(
    '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
    '<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=sports.html">'
    '<link rel="canonical" href="' + SITE_BASE + 'sports.html">'
    '<title>الرياضة — عزبة زكي</title></head><body>'
    '<p><a href="sports.html">الرياضة — نشرة الرياضة اليومية</a></p></body></html>')

# ---------- نسخة المعاينة: noindex + مسارات الصور من الجذر ----------
if PREVIEW:
    import glob as _glob
    for _f in ('style.css', 'static3.css', 'scoreboard.js', 'match.js', 'follow.js', 'notif-float.js', 'logo-fix.js', 'live-strip.js', 'ar-digits.js', 'stats.js', 'score_render.js', 'listen.js', 'pwa.js', 'page-bg.js', 'myfollows.js', 'sw.js', 'open.html', 'OneSignalSDKWorker.js', 'ny2027.js', 'ny-farewell.mp3', 'ny-whoosh.mp3', 'logo-2027.png', 'logo-2026.png', 'caf.json', 'egypt.json', 'recap.js', 'recap-2026-web.mp4', 'recap-2026-poster.jpg'):
        _src = os.path.join(ROOT, _f)
        if os.path.exists(_src):
            shutil.copy2(_src, os.path.join(OUT, _f))
    for _f in ('sitemap.xml', 'CNAME', 'robots.txt', 'ads.txt', 'site.webmanifest'):
        _p = os.path.join(OUT, _f)
        if os.path.exists(_p):
            os.remove(_p)
    open(os.path.join(OUT, 'robots.txt'), 'w', encoding='utf-8').write('User-agent: *\nDisallow: /\n')
    _IMG = ('.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif', '.ico', '.mp4')
    def _abs_assets(h):
        def _rep(m):
            attr, val = m.group(1), m.group(2)
            if val.startswith(('http', '//', 'data:', '#', '/')):
                return m.group(0)
            if val.split('?')[0].lower().endswith(_IMG) or val.startswith('logos/'):
                return '%s="/%s"' % (attr, val)
            return m.group(0)
        h = re.sub(r'(src|poster)="([^"]+)"', _rep, h)
        h = re.sub(r'(href)="([^"]+\.(?:jpg|jpeg|png|webp|svg|ico))"', _rep, h)
        h = h.replace('<body', '<body data-root="/"', 1)
        if 'name="robots"' not in h:
            h = h.replace('<head>', '<head>\n<meta name="robots" content="noindex,nofollow">', 1)
        return h
    for _p in _glob.glob(os.path.join(OUT, '*.html')):
        _h = open(_p, encoding='utf-8').read()
        _h2 = _abs_assets(_h)
        if _h2 != _h:
            open(_p, 'w', encoding='utf-8').write(_h2)
    print('preview built in preview/')

# --- ختم نسخ الملفات: أي تعديل في CSS أو JS بيغيّر رقم النسخة في كل صفحة،
#     عشان المتصفح مايفضلش شغّال بنسخة قديمة (ده كان بيخلي زر «إلغاء المتابعة» مايظهرش على الموبايل)
def bust_assets():
    import glob as _glob2
    js = ('follow.js', 'myfollows.js', 'scoreboard.js', 'live-strip.js', 'match.js',
          'page-bg.js', 'logo-fix.js', 'notif-float.js', 'weather.js', 'ar-digits.js', 'stats.js', 'score_render.js', 'pwa.js', 'ad-services.js')
    vers = {}
    for f in js:
        _p = os.path.join(ROOT, f)
        if os.path.exists(_p):
            vers[f] = hashlib.md5(open(_p, 'rb').read()).hexdigest()[:8]
    n = 0
    for _p in _glob2.glob(os.path.join(OUT, '*.html')):
        s = open(_p, encoding='utf-8').read()
        o = s
        s = re.sub(r'style\.css\?v=[0-9a-f]+', 'style.css?v=' + CSSV, s)
        for f, v in vers.items():
            s = re.sub(re.escape(f) + r'\?v=[0-9a-f]+', f + '?v=' + v, s)
        if s != o:
            open(_p, 'w', encoding='utf-8').write(s)
            n += 1
    print('asset versions: %d pages' % n)


def no_cache_meta():
    """منع المتصفح من تخزين صفحات HTML — النسخة القديمة كانت بتفضل على الموبايل"""
    import glob as _g3
    tag = ('<meta http-equiv="Cache-Control" content="no-store, no-cache, must-revalidate, max-age=0">'
           '<meta http-equiv="Pragma" content="no-cache"><meta http-equiv="Expires" content="0">')
    n = 0
    for _p in _g3.glob(os.path.join(OUT, '*.html')):
        h = open(_p, encoding='utf-8').read()
        if 'http-equiv="Cache-Control"' in h:
            continue
        if '<head>' in h:
            h2 = h.replace('<head>', '<head>' + tag, 1)
            open(_p, 'w', encoding='utf-8').write(h2)
            n += 1
    print('no-cache meta: %d pages' % n)


def ny_home_only():
    """عنصر ٢٠٢٧ (الأوفرلاي) في الصفحة الرئيسية بس — ممنوع يظهر في أي صفحة داخلية"""
    import glob as _g4
    n = 0
    for _p in _g4.glob(os.path.join(OUT, '*.html')):
        if os.path.basename(_p) == 'index.html':
            continue
        h = open(_p, encoding='utf-8').read()
        h2 = re.sub(r'\n?<script src="ny2027\.js\?v=[^"]*" defer></script>', '', h)
        if h2 != h:
            open(_p, 'w', encoding='utf-8').write(h2)
            n += 1
    print('ny2027 home-only: %d pages cleaned' % n)


RECAP_UNTIL = '2027-01-10'   # آخر يوم يظهر فيه فيلم الريكاب في الرئيسية


def recap_banner():
    """بانر فيلم الريكاب أعلى الرئيسية — بيتشال لوحده بعد RECAP_UNTIL"""
    import datetime as _dt
    p = os.path.join(OUT, 'index.html')
    if not os.path.exists(p):
        return
    h = open(p, encoding='utf-8').read()
    block = ('<section class="recap" aria-label="ملخص سنة ٢٠٢٦">'
             '<div class="recap__box">'
             '<video id="recapVideo" src="recap-2026-web.mp4" poster="recap-2026-poster.jpg" autoplay muted loop playsinline preload="metadata"></video>'
             '<button id="recapMute" class="recap__mute" type="button" aria-label="اكتم الصوت">\U0001F50A</button>'
             '</div>'
             '<div class="recap__cap">ملخص سنة ٢٠٢٦ — هوية عزبة زكي ٢٠٢٧</div>'
             '</section>')
    try:
        _rh = hashlib.md5(open(os.path.join(ROOT, 'recap.js'), 'rb').read()).hexdigest()[:8]
    except Exception:
        _rh = '1'
    tag = '<script src="recap.js?v=%s" defer></script>' % _rh
    active = _dt.date.today() <= _dt.date.fromisoformat(RECAP_UNTIL)
    if active:
        if 'id="recapVideo"' not in h:
            h = h.replace('<main class="wrap main">', block + '\n<main class="wrap main">', 1)
        if 'recap.js' not in h:
            h = h.replace('</body>', tag + '\n</body>', 1)
    else:
        h = re.sub(r'<section class="recap".*?</section>\s*', '', h, flags=re.S)
        h = re.sub(r'\n?<script src="recap\.js\?v=[^"]*" defer></script>', '', h)
    open(p, 'w', encoding='utf-8').write(h)
    print('recap banner: %s' % ('on' if active else 'off'))

bust_assets()
no_cache_meta()
ny_home_only()
recap_banner()


def media_index():
    """فهرس مكتبة الصور — كل الصور المرفوعة في data/ و logos/ (بيتولّد مع كل بناء)"""
    import glob as _gm
    exts = ('.jpg', '.jpeg', '.png', '.webp', '.gif')
    dates = {}
    try:
        _g = _sp.run(['git', 'log', '--name-only', '--format=@%ad', '--date=short', '-n', '400',
                      '--', 'data', 'logos'], cwd=ROOT, capture_output=True, text=True).stdout or ''
        _cur = ''
        for _ln in _g.splitlines():
            _ln = _ln.strip()
            if not _ln:
                continue
            if _ln.startswith('@'):
                _cur = _ln[1:]
            elif _ln not in dates:
                dates[_ln] = _cur
    except Exception:
        dates = {}
    items = []
    for _d in ('data', 'logos'):
        _base = os.path.join(ROOT, _d)
        if not os.path.isdir(_base):
            continue
        for _p in _gm.glob(os.path.join(_base, '*')):
            if not os.path.isfile(_p) or not _p.lower().endswith(exts):
                continue
            _n = os.path.basename(_p)
            _rel = '%s/%s' % (_d, _n)
            _at = dates.get(_rel) or datetime.datetime.fromtimestamp(os.stat(_p).st_mtime).strftime('%Y-%m-%d')
            items.append({'f': _n, 'dir': _d, 'url': _rel, 'size': os.stat(_p).st_size, 'at': _at})
    labels = {}
    try:
        for _sf in _gm.glob(os.path.join(ROOT, 'data', 'shop-*.json')):
            try:
                _sd = json.load(open(_sf, encoding='utf-8'))
            except Exception:
                continue
            _sh = _sd.get('shop', _sd) if isinstance(_sd, dict) else {}
            if not isinstance(_sh, dict):
                continue
            _lg = (_sh.get('logo') or '').split('?')[0]
            if _lg:
                labels[_lg] = 'شعار ' + (_sh.get('name') or 'المحل')
            for _pr in (_sh.get('products') or []):
                if not isinstance(_pr, dict):
                    continue
                _im = (_pr.get('img') or '').split('?')[0]
                if _im and _pr.get('name'):
                    labels.setdefault(_im, _pr['name'])
    except Exception:
        labels = {}
    for _it in items:
        _it['label'] = labels.get(_it['url'], '')
    items.sort(key=lambda x: (x['at'], x['f']), reverse=True)
    _out = {'generated': datetime.datetime.now().strftime('%Y-%m-%dT%H:%M'),
            'count': len(items), 'items': items}
    open(os.path.join(ROOT, 'data', 'media-index.json'), 'w', encoding='utf-8').write(
        json.dumps(_out, ensure_ascii=False, indent=1))
    print('media index: %d images' % len(items))


media_index()


def shop_build_stamp():
    """بصمة نسخة لوحة المحل — الصفحة بتقارنها بنسخة السيرفر وتحدّث نفسها لو المتصفح شايل نسخة قديمة"""
    p = os.path.join(OUT, 'shop-admin.html')
    if not os.path.exists(p):
        return
    h = open(p, encoding='utf-8').read()
    h = re.sub(r'<meta name="shopbuild" content="[0-9a-f]*">', '<meta name="shopbuild" content="">', h)
    b = hashlib.md5(h.encode('utf-8')).hexdigest()[:10]
    h = h.replace('<meta name="shopbuild" content="">', '<meta name="shopbuild" content="%s">' % b, 1)
    open(p, 'w', encoding='utf-8').write(h)
    print('shop build stamp: %s' % b)


shop_build_stamp()
