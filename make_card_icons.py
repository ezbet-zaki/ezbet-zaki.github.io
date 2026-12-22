#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""أيقونات كروت الأخبار اللي بيختار منها زياد في صفحة الإدارة.

كل أيقونة 264×264 بخلفية شفافة، رسم أبيض بسيط، وبتتحط فوق شمال الكارت.
بيتولد منها ملفات cardicon-<name>.png في جذر الموقع.
"""
import os

from PIL import Image, ImageDraw

S = 264
W = 16                      # سُمك الخط
WHITE = (255, 255, 255, 255)
SHADE = (255, 255, 255, 90)


def canvas():
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def ring(d, box, width=W):
    d.rounded_rectangle(box, radius=(box[2] - box[0]) // 2, outline=WHITE, width=width)


def news():
    im, d = canvas()
    d.rounded_rectangle([26, 40, 238, 224], radius=22, outline=WHITE, width=W)
    for y in (86, 126, 166):
        d.line([60, y, 170, y], fill=WHITE, width=W)
    d.line([186, 86, 186, 120], fill=WHITE, width=W)
    return im


def sports():
    import math
    im, d = canvas()
    d.ellipse([24, 24, 240, 240], outline=WHITE, width=W)
    cx, cy, r = 132, 132, 58
    pts = []
    for i in range(5):
        a = -math.pi / 2 + i * 2 * math.pi / 5
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    d.polygon(pts, fill=WHITE)
    for p in pts:
        a = math.atan2(p[1] - cy, p[0] - cx)
        d.line([p[0], p[1], cx + 108 * math.cos(a), cy + 108 * math.sin(a)], fill=WHITE, width=12)
    return im


def alert():
    im, d = canvas()
    d.polygon([(132, 26), (246, 226), (18, 226)], outline=WHITE, width=W)
    d.line([132, 92, 132, 158], fill=WHITE, width=W + 4)
    d.ellipse([122, 178, 144, 200], fill=WHITE)
    return im


def star():
    import math
    im, d = canvas()
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        r = 110 if i % 2 == 0 else 48
        pts.append((132 + r * math.cos(a), 138 + r * math.sin(a)))
    d.polygon(pts, fill=WHITE)
    return im


def education():
    im, d = canvas()
    d.polygon([(132, 40), (246, 96), (132, 152), (18, 96)], outline=WHITE, width=W)
    d.line([60, 118, 60, 190], fill=WHITE, width=W)
    d.arc([40, 150, 224, 250], start=0, end=180, fill=WHITE, width=W)
    return im


def weather():
    im, d = canvas()
    d.ellipse([40, 34, 148, 142], outline=WHITE, width=W)
    d.ellipse([96, 150, 168, 222], fill=WHITE)
    d.ellipse([140, 138, 210, 208], fill=WHITE)
    d.rounded_rectangle([120, 176, 236, 216], radius=20, fill=WHITE)
    return im


def pin():
    im, d = canvas()
    d.arc([40, 24, 224, 208], start=200, end=340, fill=WHITE, width=W)
    d.line([52, 112, 132, 236], fill=WHITE, width=W)
    d.line([212, 112, 132, 236], fill=WHITE, width=W)
    d.ellipse([106, 82, 158, 134], outline=WHITE, width=W)
    return im


def mosque():                       # أخبار العزبة / القرية
    im, d = canvas()
    d.line([132, 26, 132, 52], fill=WHITE, width=12)
    d.polygon([(30, 120), (132, 44), (234, 120)], outline=WHITE, width=W)
    d.rectangle([58, 120, 206, 226], outline=WHITE, width=W)
    d.rectangle([108, 162, 156, 226], outline=WHITE, width=12)
    return im


ICONS = {'news': news, 'sports': sports, 'alert': alert, 'star': star,
         'education': education, 'weather': weather, 'pin': pin, 'village': mosque}

if __name__ == '__main__':
    root = os.path.dirname(os.path.abspath(__file__))
    for name, fn in ICONS.items():
        p = os.path.join(root, 'cardicon-%s.png' % name)
        fn().save(p, optimize=True)
        print('wrote', os.path.basename(p), os.path.getsize(p), 'bytes')
