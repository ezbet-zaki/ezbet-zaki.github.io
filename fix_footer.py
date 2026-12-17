#!/usr/bin/env python3
"""يعيد رسم شريط الهاشتاجات والفوتر في كارت موجود بالفوتر الصحيح للقسم.

بيحافظ على الصورة والتصميم زي ما هما، وبيمسح الشريط السفلي فقط
(من y≈0.915H لآخر الصورة) ويرسم: هاشتاجات القسم + خط فاصل + فوتر القسم.
"""
import sys

from PIL import Image, ImageDraw, ImageFont

from card_maker import draw_tags

B = '/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf'


def F(s):
    return ImageFont.truetype(B, s)


LABEL = {'ezba': 'العزبة', 'sherbin': 'شربين', 'dakahlia': 'الدقهلية',
         'damietta': 'دمياط', 'governorates': 'أخبار المحافظات',
         'education': 'تعليم', 'accidents': 'الحوادث', 'sports': 'الرياضة',
         'variety': 'المنوعات'}
TAG = {'ezba': 'العزبة', 'sherbin': 'شربين', 'dakahlia': 'الدقهلية',
       'damietta': 'دمياط', 'governorates': 'أخبار_المحافظات',
       'education': 'تعليم', 'accidents': 'الحوادث', 'sports': 'الرياضة',
       'variety': 'المنوعات'}


def fix(path, section):
    im = Image.open(path).convert('RGB')
    W, H = im.size
    d = ImageDraw.Draw(im)
    band = int(H * 0.88)
    for y in range(band, H):
        t = (y - band) / max(1, H - band)
        d.line([(0, y), (W, y)],
               fill=(int(24 - 10 * t), int(21 - 9 * t), int(14 - 6 * t)))
    tags = ['عزبة_زكي', TAG.get(section, 'الدقهلية')]
    draw_tags(d, W - int(W * 0.058), int(H * 0.945), tags, 30, '#f9cd4f')
    d.line([(int(W * 0.058), int(H * 0.963)), (W - int(W * 0.058), int(H * 0.963))],
           fill='#4a6a96', width=2)
    d.text((int(W * 0.058), int(H * 0.982)), 'صفحة عزبة زكي - %s' % LABEL.get(section, 'أخبار الدقهلية'),
           font=F(30), fill='#b9c8dd', anchor='lm', direction='rtl', language='ar')
    im.save(path, quality=90, optimize=True)


if __name__ == '__main__':
    fix(sys.argv[1], sys.argv[2])
