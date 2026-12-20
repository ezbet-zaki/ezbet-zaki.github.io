#!/usr/bin/env python3
"""بيجيب أحداث الماتشات (جون، تبديلات، كروت، إصابات) من صفحة الماتش في فيل جول
وبيكتبها في match-events.json — مفتاحها معرّف الماتش عندنا (fg-<id>).

المصدر: نفس صفحة الماتش اللي بتفتح للزائر (https://www.filgoal.com/matches/<id>)
وفيها JSON مدمج لكل حدث: النوع، الفريق، اللاعب، والدقيقة المطلقة (CalculatedTime).

الاستخدام: python3 fetch_events.py [--limit N]
"""
import json, os, re, sys, urllib.request, argparse

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'match-events.json')
UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36'}

EV_RE = re.compile(r'\{[^{}]*"MatchEventTypeName"[^{}]*\}')
SQ_RE = re.compile(r'\{[^{}]*"PersonName"[^{}]*\}')
KIND = {
    'هدف': 'goal', 'هدف عكسي': 'own', 'ضربة جزاء': 'pen', 'ركلة جزاء': 'pen',
    'بطاقة صفراء': 'yellow', 'بطاقة حمراء': 'red',
    'تبديل': 'sub', 'إصابة': 'injury',
}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25).read().decode('utf-8', 'replace')


def events_for(mid):
    html = get('https://www.filgoal.com/matches/%s' % mid)
    out = []
    seen = set()
    for raw in EV_RE.findall(html):
        try:
            e = json.loads(raw)
        except Exception:
            continue
        eid = e.get('Id')
        if eid in seen:
            continue
        seen.add(eid)
        tname = (e.get('MatchEventTypeName') or '').strip()
        kind = KIND.get(tname, 'other')
        minute = e.get('CalculatedTime') or e.get('Time')
        out.append({
            'kind': kind,
            'type': tname,
            'team': e.get('TeamName') or '',
            'player': e.get('PlayerAName') or '',
            'player2': e.get('PlayerBName') or '',
            'minute': minute,
            'extra': e.get('CalculatedAdditionalTime') or 0,
            'half': e.get('MatchStatusName') or '',
        })
    out.sort(key=lambda x: (x['minute'] if isinstance(x['minute'], int) else 0))
    return out


def squads_for(mid):
    """التشكيل من نفس صفحة الماتش: لكل فريق الأساسي والبدلاء"""
    html = get('https://www.filgoal.com/matches/%s' % mid)
    by_team = {}
    seen = set()
    for raw in SQ_RE.findall(html):
        try:
            p = json.loads(raw)
        except Exception:
            continue
        pid = p.get('Id')
        if pid in seen:
            continue
        seen.add(pid)
        tid = p.get('TeamId')
        if tid is None:
            continue
        row = {
            'name': p.get('PersonName') or '',
            'pos': p.get('PlayerPositionName') or '',
            'num': p.get('ShirtNumber'),
            'spare': bool(p.get('IsSpare')),
            'order': p.get('Order') or 0,
        }
        by_team.setdefault(str(tid), []).append(row)
    out = {}
    for tid, players in by_team.items():
        players.sort(key=lambda r: (r['spare'], r['order']))
        out[tid] = {
            'starting': [r for r in players if not r['spare']],
            'subs': [r for r in players if r['spare']],
        }
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--limit', type=int, default=0)
    a = ap.parse_args()
    data = {}
    if os.path.exists(OUT):
        try:
            data = json.load(open(OUT, encoding='utf-8'))
        except Exception:
            data = {}
    ids = []
    try:
        caf = json.load(open(os.path.join(ROOT, 'caf.json'), encoding='utf-8'))
        for m in caf.get('matches', []):
            mid = str(m.get('id') or '')
            if mid.startswith('fg-'):
                ids.append(mid[3:])
    except Exception:
        pass
    if a.limit:
        ids = ids[:a.limit]
    ok = fail = 0
    for mid in ids:
        key = 'fg-%s' % mid
        try:
            ev = events_for(mid)
            try:
                sq = squads_for(mid)
            except Exception:
                sq = {}
            data[key] = {'events': ev, 'squads': sq}
            ok += 1
        except Exception as e:
            fail += 1
            print('فشل', key, str(e)[:60])
    json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('اتظبط:', ok, '| فشل:', fail, '| ماتشات في الملف:', len(data))
    return 0


if __name__ == '__main__':
    sys.exit(main())
