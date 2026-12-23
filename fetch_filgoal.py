# -*- coding: utf-8 -*-
"""يجيب ماتشات دوري أبطال أفريقيا والكونفدرالية + أي ماتش فيه نادي مصري من فيل جول،
ويكتبها في caf.json عشان الموقع يعرضها جنب بيانات ESPN (ESPN ناقصها ماتشات أندية مصرية)."""
import json, re, sys, urllib.request, datetime

BASE = 'https://www.filgoal.com/matches/AjaxList?date=%s'
CAF = {'دوري أبطال إفريقيا': 6, 'كأس الكونفدرالية': 7}
EGY_SKIP = ('الدوري المصري', 'كأس مصر', 'القسم الثاني', 'القسم الثالث', 'دوري القسم')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'
TZ = datetime.timezone(datetime.timedelta(hours=2))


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
                'home': m.get('HomeTeamName') or '',
                'away': m.get('AwayTeamName') or '',
                'homeLogo': logo(m.get('HomeTeamLogoUrl')),
                'awayLogo': logo(m.get('AwayTeamLogoUrl')),
                'status': st,
                'hs': m.get('HomeScore'),
                'as': m.get('AwayScore'),
                'minute': minute,
                'venue': clean_venue(m.get('StadiumName')),
                'round': m.get('RoundName') or ''
            })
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
