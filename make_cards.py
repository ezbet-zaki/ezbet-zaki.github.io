#!/usr/bin/env python3
"""يعمل صورة هيدر مصممة (1080×1350) لكل خبر في news.json ويحدّث الغلاف."""
import json, os, hashlib

from card_maker import make_card

ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)

LABEL = {'ezba': 'العزبة', 'sherbin': 'شربين', 'dakahlia': 'الدقهلية', 'damietta': 'دمياط',
         'accidents': 'الحوادث', 'sports': 'الرياضة', 'variety': 'المنوعات'}
COLOR = {'ezba': '#0d2a4a', 'sherbin': '#0d2a4a', 'dakahlia': '#0d2a4a', 'damietta': '#0d2a4a',
         'accidents': '#c8102e', 'sports': '#1f7a4d', 'variety': '#d19a12'}


FOOT = {'ezba': 'صفحة عزبة زكي - أخبار العزبة', 'sherbin': 'صفحة عزبة زكي - أخبار شربين',
        'dakahlia': 'صفحة عزبة زكي - أخبار الدقهلية', 'damietta': 'صفحة عزبة زكي - أخبار دمياط',
        'sports': 'صفحة عزبة زكي - الرياضة', 'accidents': 'صفحة عزبة زكي - الحوادث',
        'variety': 'صفحة عزبة زكي - المنوعات'}


def card_for(s):
    out = 'poster-%s.jpg' % s['id']
    # أولوية الصور: photo-<id>.jpg ← photos/<id>.jpg ← غلاف الخبر لو صورة حقيقية ← أول صورة في المعرض
    photo = None
    for cand in ('photo-%s.jpg' % s['id'], 'photos/%s.jpg' % s['id']):
        if os.path.exists(cand):
            photo = cand
            break
    if not photo and str(s.get('cover', '')).startswith('photo-') and os.path.exists(s['cover']):
        photo = s['cover']
    if not photo and s.get('gallery'):
        g = [x for x in s['gallery'] if os.path.exists(x)]
        if g:
            photo = g[0]
    h = int(hashlib.md5(s['id'].encode()).hexdigest()[:6], 16)
    if photo:
        region, zoom = 0.5, 1.0
    else:
        region = 0.42 + (h % 17) / 100.0
        zoom = 1.15 + (h % 5) * 0.05
    badge = LABEL.get(s['section'], 'عزبة زكي')
    gov = 'الدقهلية' if s.get('section') in ('ezba', 'sherbin', 'dakahlia') else ('دمياط' if s.get('section') == 'damietta' else '')
    tags = []
    for t in ('عزبة_زكي', gov, badge):
        if t and t not in tags:
            tags.append(t)
    make_card(os.path.join(ROOT, out), s['title'], s.get('excerpt', ''), s.get('date', ''),
              tags, badge, COLOR.get(s['section'], '#0d2a4a'),
              photo=photo, region=region, zoom=zoom,
              footer=FOOT.get(s['section'], 'صفحة عزبة زكي'))
    return out


def main():
    data = json.load(open('news.json', encoding='utf-8'))
    for s in data['stories']:
        s['cover'] = card_for(s)
    json.dump(data, open('news.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('cards:', len(data['stories']))


if __name__ == '__main__':
    main()
