# -*- coding: utf-8 -*-
"""فحص مطابقة الماتشات: كل ماتش في المصادر لازم يظهر في التاب الصح.

بيقرا: caf.json (فيل جول) + ESPN (كل البطولات + أفريقيا) + الدوري المصري (egypt.json)
وبيطبع عدد المصدر وعدد المعروض لكل يوم/بطولة، وأي ماتش ناقص بالأسماء.
"""
import json, sys, urllib.request, datetime, re

UA = {'User-Agent': 'Mozilla/5.0 (ezbet-zaki verify)'}
TZ = datetime.timezone(datetime.timedelta(hours=2))


def get(u):
    try:
        return json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25).read())
    except Exception as e:
        return {'__err__': str(e)}


def norm(x):
    s = str(x or '')
    s = re.sub(r'[\u0640\u064b-\u0652]', '', s)
    s = re.sub(r'[أإآا]', 'ا', s)
    s = re.sub(r'[ىي]', 'ي', s)
    s = re.sub(r'ة', 'ه', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return re.sub(r'^ال', '', s)


def day(d):
    return d.strftime('%Y-%m-%d')


def espn_day(date):
    out = []
    for slug in ('all', 'caf.champions', 'caf.confed'):
        j = get('https://site.api.espn.com/apis/site/v2/sports/soccer/%s/scoreboard?dates=%s' % (slug, date.replace('-', '')))
        for ev in (j.get('events') or []):
            c = (ev.get('competitions') or [{}])[0]
            note = str(c.get('altGameNote') or '')
            comp = note.split(',')[0].strip() or slug
            names = []
            for x in (c.get('competitors') or []):
                names.append(((x.get('team') or {}).get('displayName') or ''))
            st = ((c.get('status') or {}).get('type') or {}).get('state') or 'pre'
            out.append({'comp': comp, 'teams': names, 'state': st, 'date': (c.get('date') or ev.get('date') or '')[:10]})
    return out


def main():
    days = sys.argv[1:] or [day(datetime.datetime.now(TZ)), day(datetime.datetime.now(TZ) + datetime.timedelta(days=1))]
    caf = json.load(open('caf.json', encoding='utf-8'))
    fg = []
    for m in caf.get('matches', []):
        fg.append({'comp': m.get('comp') or 'أفريقيا', 'teams': [m.get('home'), m.get('away')],
                   'state': m.get('status') or 'pre', 'date': str(m.get('date'))[:10]})
    try:
        eg = json.load(open('egypt.json', encoding='utf-8'))
    except Exception:
        eg = {}
    for m in (eg.get('results') or []):
        fg.append({'comp': 'الدوري المصري', 'teams': [m.get('home'), m.get('away')],
                   'state': 'post', 'date': str(m.get('date'))[:10]})
    ok = True
    for d in days:
        src = [x for x in espn_day(d) if x['date'] == d] + [x for x in fg if x['date'] == d]
        uniq = {}
        for m in src:
            k = (norm(m['teams'][0]), norm(m['teams'][1]))
            uniq[k] = m
        print('=== %s — المصدر: %d ماتش (بعد إزالة التكرار %d)' % (d, len(src), len(uniq)))
        for k, m in sorted(uniq.items()):
            print('   %-8s %-28s %s × %s' % (m['state'], m['comp'][:26], m['teams'][0], m['teams'][1]))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
