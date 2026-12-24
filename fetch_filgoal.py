# -*- coding: utf-8 -*-
"""يجيب ماتشات دوري أبطال أفريقيا والكونفدرالية + أي ماتش فيه نادي مصري من فيل جول،
ويكتبها في caf.json عشان الموقع يعرضها جنب بيانات ESPN (ESPN ناقصها ماتشات أندية مصرية)."""
import json, re, sys, urllib.request, datetime

BASE = 'https://www.filgoal.com/matches/AjaxList?date=%s'
CAF = {'دوري أبطال إفريقيا': 6, 'كأس الكونفدرالية': 7}
EGY_SKIP = ('الدوري المصري', 'كأس مصر', 'القسم الثاني', 'القسم الثالث', 'دوري القسم')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'
TZ = datetime.timezone(datetime.timedelta(hours=2))




def clean_name(v):
    return ' '.join(str(v or '').split())


def cairo_today():
    return datetime.datetime.now(TZ).date()


def fetch(date_str):
    req = urllib.request.Request(BASE % date_str, headers={'User-Agent': UA, 'X-Requested-With': 'XMLHttpRequest'})
    with urllib.request.urlopen(req, timeout=25) as r:
        raw = r.read().decode('utf-8', 'ignore')
    try:
        return json.loads(raw)
    except Exception:
        return []


def egypt_clubs():
    names = set()
    try:
        e = json.load(open('egypt.json', encoding='utf-8'))
        for r in e.get('standings', []):
            if r.get('team'):
                names.add(r['team'])
    except Exception:
        pass
    names |= {'الأهلي', 'الزمالك', 'بيراميدز', 'المصري', 'سموحة', 'إنبي', 'بتروجت', 'مودرن سبورت',
              'المقاولون العرب', 'طلائع الجيش', 'غزل المحلة', 'الجونة', 'الاتحاد السكندري', 'البنك الأهلي',
              'سيراميكا كليوباترا', 'وادي دجلة', 'زد', 'بترول أسيوط', 'أبو قير للأسمدة', 'القناة'}
    return names


def norm(s):
    s = re.sub(r'[\u0640\u064b-\u0652]', '', str(s or ''))
    s = s.replace('ال', '', 1) if s.startswith('ال') else s
    return re.sub(r'[^\w\u0621-\u064a]', '', s)


def is_egy(name, clubs):
    n = norm(name)
    for c in clubs:
        cn = norm(c)
        if not cn:
            continue
        if n == cn or n.startswith(cn) or cn.startswith(n):
            return True
    return False


def status_of(m):
    st = (m.get('CurrentMatchStatus') or (m.get('MatchStatusHistory') or [{}])[-1] or {})
    nm = st.get('MatchStatusName') or ''
    if nm in ('انتهت', 'بعد الترجيح', 'انتهت بعد وقت إضافي', 'ألغيت', 'تأجلت'):
        return 'post', None
    if nm in ('لم تبدأ', 'بعد قليل', ''):
        return 'pre', None
    el = st.get('TimeElapsed') or {}
    mins = el.get('Minutes')
    if not isinstance(mins, (int, float)):
        return 'in', None
    mins = int(mins)
    # استراحة ما بين الشوطين: العدّاد بيرجع صفر، فبنعرض 45 بدل رقم غلط
    if 'استراحة' in nm or 'استراحه' in nm:
        return 'in', 45
    # الشوط الثاني: الوقت المنقضي محسوب من بداية الشوط، فبنجمع 45
    if 'الثاني' in nm or 'الثانى' in nm:
        mins += 45
    elif 'إضافي' in nm or 'اضافي' in nm:
        mins += 90
    return 'in', mins


def clean_venue(v):
    v = re.sub(r'\s*\([^)]*\)\s*$', '', str(v or '')).strip()
    return v


def logo(u):
    u = str(u or '')
    if u.startswith('//'):
        u = 'https:' + u
    return u



ONSPORT_CHANNEL = 'UCo2TvjBHS1BtyIkeGGTMe6w'
ONSPORT_HANDLE = '@ONSporteg'


def _norm_ar(t):
    t = str(t or '')
    for a, b in (('أ', 'ا'), ('إ', 'ا'), ('آ', 'ا'), ('ى', 'ي'), ('ة', 'ه'), ('ـ', '')):
        t = t.replace(a, b)
    return ' '.join(t.split())


def onsport_live():
    """بيرجّع (اسم الفيديو المباشر, اللينك) لو قناة أون سبورت الرسمية على يوتيوب بتبث دلوقتي، وإلا None."""
    url = 'https://www.youtube.com/%s/live' % ONSPORT_HANDLE
    try:
        req = urllib.request.Request(url, headers={
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
            'Accept-Language': 'ar,en'})
        with urllib.request.urlopen(req, timeout=20) as r:
            final = r.geturl()
            html = r.read().decode('utf-8', 'ignore')
    except Exception as e:
        print('  watch: تعذر فحص يوتيوب (%s)' % e)
        return None
    vid = None
    if '/watch?v=' in final:
        vid = final.split('/watch?v=')[1].split('&')[0]
    elif '"isLive":true' in html:
        m = re.search(r'"videoId":"([\w-]{6,})"', html)
        vid = m.group(1) if m else None
    if not vid:
        return None
    title = ''
    m = re.search(r'<meta name="title" content="([^"]{0,200})"', html)
    if m:
        title = m.group(1)
    else:
        m = re.search(r'"videoDetails":\{[^}]*"title":"([^"]{0,200})"', html)
        if m:
            title = m.group(1)
    return (title, 'https://www.youtube.com/watch?v=' + vid)


def attach_watch(matches):
    """بس لو فيه بث مباشر فعلي من الناقل الرسمي — غير كده مفيش زرار خالص."""
    live = onsport_live()
    for m in matches:
        m.pop('watch', None)
        if m.get('status') != 'in':
            continue
        comp = _norm_ar(m.get('comp'))
        if 'الدوري المصري' not in comp and 'الدورى المصرى' not in comp:
            continue
        if not live:
            continue
        title = _norm_ar(live[0])
        names = [_norm_ar(m.get('home')), _norm_ar(m.get('away'))]
        # لازم عنوان البث فيه اسم واحد من الفريقين على الأقل — عشان منربطش ماتش ببث مش بتاعه
        if any(n and n in title for n in names):
            m['watch'] = {'name': 'أون سبورت', 'url': live[1], 'title': live[0]}
            print('  watch: %s × %s → %s' % (m.get('home'), m.get('away'), live[1]))
        else:
            print('  watch: فيه بث مباشر بس مش للماتش (%s)' % live[0][:60])
    return matches

def main():
    clubs = egypt_clubs()
    today = cairo_today()
    quick = '--quick' in sys.argv
    lo, hi = (-1, 4) if quick else (-6, 5)
    days = [(today + datetime.timedelta(days=d)).isoformat() for d in range(lo, hi + 1)]
    out, seen = [], set()
    for d in days:
        for m in fetch(d):
            champ = m.get('ChampionshipName') or ''
            names_all = '%s %s' % (m.get('HomeTeamName') or '', m.get('AwayTeamName') or '')
            if any(k in champ + names_all for k in ('سيدات', 'ناشئين', 'شباب', 'تحت 20', 'تحت 18')):
                continue
            order = CAF.get(champ)
            if order is None:
                if 'الدوري المصري' in champ and 'القسم' not in champ:
                    order = 5   # الدوري المصري الممتاز — قسم لوحده في الصفحة
                else:
                    continue
            key = (m.get('HomeTeamName'), m.get('AwayTeamName'), (m.get('Date') or '')[:10])
            if key in seen:
                continue
            seen.add(key)
            st, minute = status_of(m)
            out.append({
                'id': 'fg-%s' % m.get('Id'),
                'date': (m.get('Date') or '') + '+02:00',
                'comp': champ,
                'order': order,
                'home': clean_name(m.get('HomeTeamName')) or '',
                'away': clean_name(m.get('AwayTeamName')) or '',
                'homeLogo': logo(m.get('HomeTeamLogoUrl')),
                'awayLogo': logo(m.get('AwayTeamLogoUrl')),
                'status': st,
                'hs': m.get('HomeScore'),
                'as': m.get('AwayScore'),
                'minute': minute,
                'venue': clean_venue(m.get('StadiumName')),
                'round': m.get('RoundName') or ''
            })
    # حماية من اللقطات القديمة: فيل جول أحيانًا بيرجّع دقيقة أقدم من اللي عرضناها
    # (كاش)، فبنمنع إن الدقيقة ترجع لورا أو إن الماتش يرجع "لم تبدأ" وهو شغال
    try:
        prev_all = json.load(open('caf.json', encoding='utf-8')).get('matches', [])
    except Exception:
        prev_all = []
    prev_by_id = {m.get('id'): m for m in prev_all if m.get('id')}
    for m in out:
        p = prev_by_id.get(m.get('id'))
        if not p or p.get('status') != 'in':
            continue
        if m['status'] == 'pre':
            m['status'] = 'in'
            m['minute'] = p.get('minute')
            m['hs'] = p.get('hs') if m.get('hs') is None else m.get('hs')
            m['as'] = p.get('as') if m.get('as') is None else m.get('as')
        pm, nm = p.get('minute'), m.get('minute')
        if isinstance(pm, (int, float)) and (not isinstance(nm, (int, float)) or nm < pm):
            m['minute'] = int(pm)

    if quick:
        # في التحديث السريع بنحدّث نافذة الأيام القريبة بس، ونسيب باقي الأيام زي ما هي
        lo_d = days[0]
        hi_d = days[-1]
        try:
            prev = json.load(open('caf.json', encoding='utf-8')).get('matches', [])
        except Exception:
            prev = []
        keep = [m for m in prev if not (lo_d <= (m.get('date') or '')[:10] <= hi_d)]
        out = keep + out
    out.sort(key=lambda x: x['date'])
    attach_watch(out)
    data = {
        'updated_iso': datetime.datetime.now(TZ).replace(microsecond=0).isoformat(),
        'source': 'FilGoal',
        'source_url': 'https://www.filgoal.com/matches',
        'matches': out
    }
    with open('caf.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    caf = [x for x in out if x['order'] in (6, 7)]
    print('total %d | caf %d | egypt-in-other %d' % (len(out), len(caf), len(out) - len(caf)))
    for x in out:
        if x['date'][:10] in (today.isoformat(), (today + datetime.timedelta(days=1)).isoformat()):
            print(' ', x['date'][:16], x['comp'], '|', x['home'], '×', x['away'], '|', x['status'], x['hs'], x['as'])


if __name__ == '__main__':
    main()
