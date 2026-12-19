#!/usr/bin/env python3
"""بينزّل شعارات الفرق الناقصة في logos/teams.

الموقع بيعرض الشعارات من ملفات محلية (logos/teams/espn-<id>.png و fg-<id>.png)،
ولو الملف مش موجود الصورة بتتكسر ويظهر بادج بحروف الفريق. السكربت بيجمع كل فرق
البطولات اللي بنعرضها من ESPN + فرق caf.json من فيل جول، وينزّل أي ملف ناقص.

الاستخدام:  python3 fetch_logos.py            (آخر 21 يوم + الجاي 10 أيام)
            python3 fetch_logos.py --days 60  (مدى أوسع)
"""
import argparse, json, os, re, sys, urllib.request, datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'logos', 'teams')
UA = {'User-Agent': 'Mozilla/5.0 (compatible; ezbet-zaki/1.0)'}

SLUGS = [
    'caf.champions', 'caf.confed', 'egy.1', 'caf.nations',
    'ger.1', 'ita.1', 'eng.1', 'esp.1', 'fra.1', 'fra.coupe', 'por.1', 'ned.1',
    'tur.1', 'sau.1', 'uae.1', 'qat.1', 'uefa.champions', 'uefa.europa', 'uefa.conference',
    'fifa.world', 'fifa.worldq.caf', 'all',
]


def get(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def collect_espn(days_back, days_fwd):
    ids = {}
    today = datetime.date.today()
    dates = [(today + datetime.timedelta(days=i)).strftime('%Y%m%d')
             for i in range(-days_back, days_fwd + 1)]
    for slug in SLUGS:
        for d in dates:
            try:
                j = json.loads(get('https://site.api.espn.com/apis/site/v2/sports/soccer/%s/scoreboard?dates=%s' % (slug, d)))
            except Exception:
                continue
            for ev in j.get('events', []) or []:
                for c in ev.get('competitions', []) or []:
                    for t in c.get('competitors', []) or []:
                        team = t.get('team') or {}
                        tid = str(team.get('id') or '')
                        if tid:
                            ids[tid] = team.get('displayName') or ''
    return ids


def collect_filgoal():
    ids = {}
    try:
        d = json.load(open(os.path.join(ROOT, 'caf.json'), encoding='utf-8'))
    except Exception:
        return ids
    for m in d.get('matches', []) or []:
        for key in ('homeLogo', 'awayLogo'):
            u = str(m.get(key) or '')
            mm = re.search(r'/Photos/Team/Medium/(\d+)\.png', u)
            if mm:
                ids[mm.group(1)] = u
    return ids


def save_png(data, path):
    try:
        from PIL import Image
        import io
        im = Image.open(io.BytesIO(data)).convert('RGBA')
        if max(im.size) > 96:
            im.thumbnail((96, 96), Image.LANCZOS)
        im.save(path, 'PNG')
    except Exception:
        with open(path, 'wb') as f:
            f.write(data)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--days', type=int, default=21, help='كام يوم لورا')
    ap.add_argument('--fwd', type=int, default=10, help='كام يوم لقدام')
    a = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)

    espn = collect_espn(a.days, a.fwd)
    fg = collect_filgoal()
    print('فرق ESPN:', len(espn), '| فرق فيل جول:', len(fg))

    added = failed = 0
    for tid in sorted(espn):
        path = os.path.join(OUT, 'espn-%s.png' % tid)
        if os.path.exists(path) and os.path.getsize(path) > 200:
            continue
        try:
            data = get('https://a.espncdn.com/i/teamlogos/soccer/500/%s.png' % tid)
            if len(data) < 300:
                raise ValueError('صورة صغيرة')
            save_png(data, path)
            added += 1
        except Exception as e:
            failed += 1
            print('فشل شعار ESPN', tid, espn[tid], e)

    for tid, url in sorted(fg.items()):
        path = os.path.join(OUT, 'fg-%s.png' % tid)
        if os.path.exists(path) and os.path.getsize(path) > 200:
            continue
        try:
            data = get(url)
            if len(data) < 300:
                raise ValueError('صورة صغيرة')
            save_png(data, path)
            added += 1
        except Exception as e:
            failed += 1
            print('فشل شعار فيل جول', tid, e)

    total = len([f for f in os.listdir(OUT) if f.endswith('.png')])
    print('اتضاف:', added, '| فشل:', failed, '| إجمالي الملفات:', total)
    return 0


if __name__ == '__main__':
    sys.exit(main())
