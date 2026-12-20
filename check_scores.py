#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فحص اتجاه النتيجة — بيوقف البناء لو رقم فريق اتعرض جنب الفريق التاني.

القاعدة في صفحات الموقع (rtl): صاحب الأرض رقمه بيقعد على يمينه، والضيف على شماله.
عشان كده مكوّن النتيجة الوحيد (score_render.js) بيرسم الحاوية dir="rtl" وبيحط
أهداف صاحب الأرض (data-hs) قبل أهداف الضيف (data-as) في الـDOM — فأول عنصر
بيقعد على اليمين. الفحص ده بيمشي على تلات حاجات:

١) فحص الكود: أي حاوية فيها data-hs و data-as لازم تكون dir="rtl"، وممنوع
   data-as يجي قبل data-hs، وممنوع دمج النتيجتين في نص واحد زي «3 - 1».
٢) فحص الرسم: بنستخدم node عشان نرندر النتيجة من EZScore.pair ببيانات ماتشات
   حقيقية من caf.json (بنتايج مختلفة) ونتأكد إن كل رقم راح لجهته.
٣) فحص الربط: الكارت في live-strip.js لازم يستخدم المكوّن ده، مش يكتب النتيجة بنفسه.

أي فشل بيرجع بكود ١، و build_site.py بيوقف على طول.
"""
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
JS_FILES = ['score_render.js', 'live-strip.js', 'scoreboard.js', 'match.js', 'follow.js', 'myfollows.js']
problems = []


def read(name):
    with open(os.path.join(ROOT, name), encoding='utf-8') as f:
        return f.read()


# ---------- ١) فحص الكود ----------
for name in JS_FILES:
    try:
        src = read(name)
    except IOError:
        continue
    for m in re.finditer(r'<[a-zA-Z][^<>]*>', src):
        tag = m.group(0)
        if 'data-hs' in tag and 'data-as' in tag and 'dir="rtl"' not in tag:
            problems.append('%s: حاوية نتيجة فيها data-hs و data-as من غير dir="rtl"' % name)
        if 'data-hs' in tag and 'data-as' in tag and tag.index('data-as') < tag.index('data-hs'):
            problems.append('%s: data-as قبل data-hs — النتيجة هتطلع مقلوبة' % name)
    # دمج النتيجتين في نص واحد — بيتقلب في rtl
    for m in re.finditer(r"""(hs|HomeScore)\s*\+\s*['"]\s*[-:–—]""", src):
        problems.append('%s: دمج نتيجة الفريقين في نص واحد (%s + فاصل)' % (name, m.group(1)))
    for m in re.finditer(r"""['"]\s*[-:–—]\s*['"]\s*\+\s*(as|AwayScore)""", src):
        problems.append('%s: دمج نتيجة الفريقين في نص واحد (فاصل + %s)' % (name, m.group(1)))

# ---------- ٣) فحص الربط ----------
try:
    live = read('live-strip.js')
    if 'EZScore.pair(' not in live:
        problems.append('live-strip.js: كارت الماتش مش بيستخدم مكوّن النتيجة EZScore.pair')
except IOError:
    pass

# ---------- ٢) فحص الرسم ببيانات حقيقية ----------
NODE_JS = r"""
const fs = require('fs');
const S = require('./score_render.js');
const data = JSON.parse(fs.readFileSync('caf.json', 'utf8'));
const ms = (data.matches || []).filter(function (m) {
  return m.status === 'post' && m.hs != null && m.as != null && m.hs !== '' && m.as !== '' && String(m.hs) !== String(m.as);
});
if (!ms.length) { console.error('NO_FIXTURES'); process.exit(3); }
console.log(JSON.stringify(ms.slice(0, 10).map(function (m) {
  return { home: m.home, away: m.away, hs: String(m.hs), as: String(m.as), html: S.pair(m.hs, m.as) };
})));
"""

node = shutil.which('node')
if not node:
    problems.append('مفيش node على الجهاز — فحص رسم النتيجة ماقدرش يشتغل')
else:
    r = subprocess.run([node, '-e', NODE_JS], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        problems.append('فحص الرسم فشل: %s' % ((r.stderr or r.stdout or '').strip()[:300]))
    else:
        try:
            fixtures = json.loads(r.stdout)
        except ValueError:
            fixtures = []
            problems.append('مخرجات فحص الرسم مش JSON')
        if not fixtures:
            problems.append('مفيش ماتشات منتهية بنتايج مختلفة في caf.json — الفحص محتاج حالة زي 3-1')
        for f in fixtures:
            html = f['html']
            label = '%s %s-%s %s' % (f['home'], f['hs'], f['as'], f['away'])
            if 'dir="rtl"' not in html:
                problems.append('%s: النتيجة مش في حاوية rtl' % label)
            if html.find('data-hs') > html.find('data-as'):
                problems.append('%s: data-as قبل data-hs — مقلوبة' % label)
            mh = re.search(r'data-hs>([^<]*)<', html)
            ma = re.search(r'data-as>([^<]*)<', html)
            if not mh or mh.group(1) != f['hs']:
                problems.append('%s: رقم صاحب الأرض مش مربوط بـ data-hs' % label)
            if not ma or ma.group(1) != f['as']:
                problems.append('%s: رقم الضيف مش مربوط بـ data-as' % label)
        print('فحص النتيجة: %d ماتش حقيقي اتفحص (منهم %s)' % (
            len(fixtures), '، '.join('%s %s-%s %s' % (f['home'], f['hs'], f['as'], f['away']) for f in fixtures[:3])))

if problems:
    print('\n'.join(['✗ فحص اتجاه النتيجة فشل:'] + ['  - ' + p for p in problems]))
    sys.exit(1)
print('✓ اتجاه النتيجة سليم: صاحب الأرض على اليمين في كل مكوّن')
