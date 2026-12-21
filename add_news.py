#!/usr/bin/env python3
"""إضافة خبر جديد للموقع في أمر واحد.
مثال:
python add_news.py --title "عنوان الخبر" --section sherbin --date "الأحد 13 ديسمبر 2026" \
  --excerpt "سطرين مختصرين" --text "الفقرة الأولى|الفقرة الثانية" \
  --cover photo-mahatta-3.jpg --source "منشور صفحة عزبة زكي" --question "سؤالك للقراء"
"""
import argparse, json, os, re, subprocess, sys

SECTIONS = ['ezba', 'sherbin', 'dakahlia', 'damietta', 'accidents', 'sports', 'variety']
ROOT = os.path.dirname(os.path.abspath(__file__))


def slug(t):
    t = re.sub(r'[^\w\u0600-\u06FF ]+', '', t).strip().replace(' ', '-')
    return t[:40] or 'khabar'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--title', required=True)
    ap.add_argument('--section', required=True, choices=SECTIONS)
    ap.add_argument('--date', required=True)
    ap.add_argument('--excerpt', default='')
    ap.add_argument('--text', default='', help='الفقرات مفصولة بـ |')
    ap.add_argument('--cover', default='logo.png', help='اسم صورة موجودة في الريبو')
    ap.add_argument('--source', default='منشور صفحة عزبة زكي')
    ap.add_argument('--question', default='')
    ap.add_argument('--id', default='', help='slug إنجليزي قصير للرابط (news-<id>.html) — مطلوب عمليًا')
    ap.add_argument('--push', action='store_true', help='يعمل commit و push تلقائي')
    a = ap.parse_args()

    path = os.path.join(ROOT, 'news.json')
    data = json.load(open(path, encoding='utf-8'))
    sid = (a.id or '').strip() or slug(a.title)
    if re.search(r'[\u0600-\u06FF]', sid):
        print('تحذير: الـslug فيه حروف عربية — استخدم --id بإنجليزي قصير (زي sports-bulletin-21dec)', file=sys.stderr)
    if any(s['id'] == sid for s in data['stories']):
        sid += '-' + str(len(data['stories']) + 1)
    blocks = [{'kind': 'p', 'text': p.strip()} for p in a.text.split('|') if p.strip()]
    import datetime as _dt
    data['stories'].insert(0, {
        'id': sid, 'section': a.section, 'kicker': '', 'date': a.date,
        'published': _dt.datetime.now().astimezone().isoformat(timespec='seconds'),
        'title': a.title, 'excerpt': a.excerpt or (blocks[0]['text'][:120] if blocks else ''),
        'cover': a.cover, 'source': a.source, 'blocks': blocks,
        'question': a.question, 'gallery': [], 'galleryLabel': '',
    })
    json.dump(data, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('اتضاف الخبر:', sid, '| إجمالي الأخبار:', len(data['stories']))
    subprocess.run([sys.executable, os.path.join(ROOT, 'build_site.py')], check=False)
    if a.push:
        subprocess.run(['git', 'add', '-A'], cwd=ROOT, check=False)
        subprocess.run(['git', 'commit', '-m', 'news: ' + a.title], cwd=ROOT, check=False)
        r = subprocess.run(['git', 'push', 'origin', 'main'], cwd=ROOT, check=False)
        if r.returncode != 0:
            print('فشل الـpush — راجع الخطأ فوق')
            return
        print('اترفع، بنتأكد إن الصفحة بقت حية...')
        import time, urllib.request
        live = 'https://ezbet-zaki.github.io/news-%s.html' % sid
        for i in range(20):
            try:
                code = urllib.request.urlopen(live + '?cb=%d' % i, timeout=20).status
                if code == 200:
                    print('حية 200:', live)
                    break
            except Exception:
                pass
            time.sleep(15)
        else:
            print('لسه مش حية (404؟) — شوف حالة البناء من GitHub Pages API وأعد البناء')


if __name__ == '__main__':
    main()
