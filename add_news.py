#!/usr/bin/env python3
"""إضافة خبر جديد للموقع في أمر واحد.
مثال:
python add_news.py --title "عنوان الخبر" --section sherbin --date "الأحد 13 ديسمبر 2026" \
  --excerpt "سطرين مختصرين" --text "الفقرة الأولى|الفقرة الثانية" \
  --cover photo-mahatta-3.jpg --source "منشور صفحة عزبة زكي" --question "سؤالك للقراء"
"""
import argparse, json, os, re, subprocess, sys

SECTIONS = ['ezba', 'sherbin', 'dakahlia', 'accidents', 'sports', 'variety']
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
    ap.add_argument('--push', action='store_true', help='يعمل commit و push تلقائي')
    a = ap.parse_args()

    path = os.path.join(ROOT, 'news.json')
    data = json.load(open(path, encoding='utf-8'))
    sid = slug(a.title)
    if any(s['id'] == sid for s in data['stories']):
        sid += '-' + str(len(data['stories']) + 1)
    blocks = [{'kind': 'p', 'text': p.strip()} for p in a.text.split('|') if p.strip()]
    data['stories'].insert(0, {
        'id': sid, 'section': a.section, 'kicker': '', 'date': a.date,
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
        subprocess.run(['git', 'push', 'origin', 'main'], cwd=ROOT, check=False)
        print('اترفع على الموقع، هيظهر خلال دقيقة')


if __name__ == '__main__':
    main()
