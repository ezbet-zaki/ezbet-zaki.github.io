# -*- coding: utf-8 -*-
"""مرسل إشعارات الماتشات: بيقارن بيانات فيل جول بالحالة المحفوظة ويبعت إشعار
لمتابعي الفريقين عند بداية الماتش، أي جون، ونهاية الماتش.

بيشتغل من GitHub Actions كل ٥ دقايق وقت الماتشات.
مفتاح الإرسال بييجي من GitHub Secrets (ONESIGNAL_REST_KEY) — ممنوع في الكود.
"""
import json, os, re, sys, urllib.request, datetime

APP_ID = os.environ.get('ONESIGNAL_APP_ID', '71d3ffb3-872b-4015-8c1c-57fdbc1796ca')
REST_KEY = os.environ.get('ONESIGNAL_REST_KEY', '')
STATE = 'push_state.json'
SITE = 'https://ezbet-zaki.github.io'
TZ = datetime.timezone(datetime.timedelta(hours=2))


def team_tag(name):
    s = re.sub(r'[\u0640\u064b-\u0652]', '', str(name or '')).replace('  ', ' ').strip().lower()
    h = 0
    for ch in s:
        h = (h * 31 + ord(ch)) & 0xFFFFFFFF
    n = h
    digits = '0123456789abcdefghijklmnopqrstuvwxyz'
    out = ''
    while True:
        out = digits[n % 36] + out
        n //= 36
        if n == 0:
            break
    return 'team_' + out


def load_state():
    try:
        return json.load(open(STATE, encoding='utf-8'))
    except Exception:
        return {}


def save_state(st):
    json.dump(st, open(STATE, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, sort_keys=True)


def send(title, body, url, tags):
    if not REST_KEY:
        print('no REST key — skip send')
        return False
    filters = []
    for i, t in enumerate(tags):
        if i:
            filters.append({'operator': 'OR'})
        filters.append({'field': 'tag', 'key': t, 'value': '1'})
    payload = {
        'app_id': APP_ID,
        'headings': {'ar': title, 'en': title},
        'contents': {'ar': body, 'en': body},
        'url': url,
        'chrome_web_icon': SITE + '/icon-192.png',
        'target_channel': 'push',
    }
    if filters:
        payload['filters'] = filters
    else:
        payload['included_segments'] = ['Subscribed Users']
    req = urllib.request.Request(
        'https://api.onesignal.com/notifications?c=push',
        data=json.dumps(payload).encode('utf-8'),
        headers={'Content-Type': 'application/json', 'Authorization': 'Key ' + REST_KEY},
        method='POST')
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            print('sent', r.status, r.read()[:200])
        return True
    except Exception as e:
        print('send failed', e)
        return False


def main():
    if not os.path.exists('caf.json'):
        print('no caf.json')
        return
    data = json.load(open('caf.json', encoding='utf-8'))
    matches = [m for m in data.get('matches', []) if str(m.get('id', '')).startswith('fg-')]
    st = load_state()
    sent = 0
    for m in matches:
        mid = m['id']
        prev = st.get(mid) or {}
        cur = {'status': m.get('status'), 'hs': m.get('hs'), 'as': m.get('as'), 'minute': m.get('minute')}
        if prev:
            tags = [team_tag(m['home']), team_tag(m['away'])]
            link = SITE + '/match.html?fg=' + mid
            home, away = m['home'], m['away']
            if prev.get('status') == 'pre' and cur['status'] == 'in':
                send('بدأ الماتش', '%s × %s — %s' % (home, away, m.get('comp', '')), link, tags); sent += 1
            elif prev.get('status') == 'in' and cur['status'] == 'in':
                ph, pa = prev.get('hs'), prev.get('as')
                pm, cm = prev.get('minute'), cur.get('minute')
                # نهاية الشوط الأول: أول مرة الدقيقة توصل 45
                if pm is not None and cm is not None and pm < 45 <= cm and not prev.get('ht'):
                    send('نهاية الشوط الأول', '%s %s - %s %s — %s' % (home, cur['hs'], cur['as'], away, m.get('comp', '')), link, tags); sent += 1
                    cur['ht'] = 1
                if ph is not None and cur['hs'] is not None and (ph != cur['hs'] or pa != cur['as']):
                    send('جون!', '%s %s - %s %s' % (home, cur['hs'], cur['as'], away), link, tags); sent += 1
            elif prev.get('status') == 'in' and cur['status'] == 'post':
                send('انتهى الماتش', '%s %s - %s %s' % (home, cur['hs'], cur['as'], away), link, tags); sent += 1
        st[mid] = cur
    # نشيل الماتشات القديمة من الحالة
    keep = {m['id'] for m in matches}
    st = {k: v for k, v in st.items() if k in keep or k.startswith('__')}
    save_state(st)
    print('events sent:', sent)


def push_news(st):
    """أي خبر رياضة جديد في news.json بيتبعت لكل المشتركين — مرة واحدة لكل خبر."""
    if not os.path.exists('news.json'):
        return 0
    try:
        data = json.load(open('news.json', encoding='utf-8'))
    except Exception:
        return 0
    seen = set(st.get('__news__') or [])
    sent = 0
    for n in (data.get('stories') or [])[:12]:
        sid = str(n.get('id') or '')
        if not sid or sid in seen:
            continue
        seen.add(sid)
        if n.get('section') not in ('sports', 'main'):
            continue
        pub = str(n.get('published') or '')
        try:
            when = datetime.datetime.fromisoformat(pub)
            if (datetime.datetime.now(TZ) - when).total_seconds() > 6 * 3600:
                continue
        except Exception:
            pass
        title = n.get('title') or ''
        link = SITE + '/news-' + sid + '.html'
        if send('خبر جديد', title, link, []):
            sent += 1
        if sent >= 2:
            break
    st['__news__'] = sorted(seen)[-400:]
    return sent


if __name__ == '__main__':
    _st = load_state()
    main()
    _st = load_state()
    _st['__news__'] = _st.get('__news__') or []
    push_news(_st)
    save_state(_st)
