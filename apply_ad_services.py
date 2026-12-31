#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تركيب إعلان فيديو «خدمات البلد» في مولّد الموقع (build_site.py).

بيشغّل نفسه أكتر من مرة من غير مشاكل (idempotent). بعد تشغيله:
    python3 build_site.py && git add -A && git commit -m "..." && git push origin main

المطلوب وجوده في نفس مجلد الريبو قبل التشغيل:
    ad-services.js  /  ad-services-720.mp4  /  ad-services-poster.jpg
"""
import io
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BS = os.path.join(HERE, 'build_site.py')
TAG = '<script src="ad-services.js?v={ASV}" defer></script>'

if not os.path.exists(BS):
    sys.exit('مفيش build_site.py في %s' % HERE)
for f in ('ad-services.js', 'ad-services-720.mp4', 'ad-services-poster.jpg'):
    if not os.path.exists(os.path.join(HERE, f)):
        sys.exit('ناقص ملف: %s' % f)

src = io.open(BS, encoding='utf-8').read()
orig = src
done = []

# 1) بصمة إصدار الملف (زي باقي ملفات الجافاسكريبت)
if 'def _asv(' not in src:
    anchor = 'def _safe_imgs(h):'
    block = (
        "def _asv():\n"
        "    import hashlib\n"
        "    try:\n"
        "        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ad-services.js'), 'rb') as f:\n"
        "            return hashlib.md5(f.read()).hexdigest()[:8]\n"
        "    except Exception:\n"
        "        return '1'\n"
        "\n"
        "\n"
        "ASV = _asv()\n"
        "\n"
        "\n"
    )
    if anchor not in src:
        sys.exit('مش لاقي مكان إضافة _asv() في build_site.py')
    src = src.replace(anchor, block + anchor, 1)
    done.append('_asv()')

# 2) تحميل السكربت في كل الصفحات (جوه shell)
if 'src="ad-services.js?v=' not in src:
    ny = '<script src="ny2027.js?v=7" defer></script>'
    if ny in src:
        src = src.replace(ny, ny + '\n' + TAG, 1)
    else:
        sys.exit('مش لاقي سطر ny2027.js في build_site.py')
    done.append('script tag')

# 3) ضمه لقائمة الملفات اللي بيتغير رقم نسختها مع أي تعديل
if "'score_render.js', 'pwa.js')" in src:
    key = "'score_render.js', 'pwa.js')"
    if key in src:
        src = src.replace(key, "'score_render.js', 'pwa.js', 'ad-services.js')", 1)
        done.append('bust_assets')

if src != orig:
    io.open(BS, 'w', encoding='utf-8').write(src)
print('build_site.py: ' + (', '.join(done) if done else 'متظبط أصلاً — مفيش تغيير'))
