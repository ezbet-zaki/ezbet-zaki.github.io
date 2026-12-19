#!/usr/bin/env python3
"""صورة هيدر مصممة لكل خبر — 1080×1350 (4:5).

صورة حقيقية خلفية + تعتيم كحلي متدرج + إطار دهبي + شعار الصفحة + بادج القسم
+ عنوان كبير بيتظبط مقاسه لوحده + سطر توضيحي + تاريخ + هاشتاجات.

قواعد ثابتة:
- أي حرف مش موجود في الخط بيتشال أو بيتبدل (زياد بيرفض العربي المكسور).
- مسافة 40 بكسل على الأقل بين العنوان والتوضيح، والعنوان بينزّل مقاسه لو طويل.
"""
from functools import lru_cache

from PIL import Image, ImageDraw, ImageFont, ImageFilter

B = '/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf'
LAT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
NAVY = (0, 26, 63)
GOLD = '#d19a12'
LOGO = 'logo.png'
FALLBACKS = ['hdr-start.jpg', 'hdr-end.jpg']   # صور حقيقية للقرية
W, H = 1080, 1350
GAP = 40                                        # أقل مسافة بين العنوان والتوضيح
HEAD_TOP_MIN = 300                              # تحت الشعار والتاريخ

# بدائل للرموز اللي الخط مفيهاش
REPL = {'\u00ab': '', '\u00bb': '', '\u2026': '..', '\u2022': '-', '\u2013': '-',
        '\u2014': '-', '\u200f': '', '\u200e': '', '\u00a0': ' ', '\u060c': '\u060c',
        '(': '', ')': '', '[': '', ']': '', '{': '', '}': '',
        # رموز مش موجودة في خط Noto Sans Arabic — بتطلع مربع فاضي، فبنبدلها بحاجة سليمة
        '%': '\u066a', '|': '\u060c', '/': '\u060c ', '#': '', '_': ' ',
        '\\': '\u060c', '~': '', '<': '', '>': ''}


@lru_cache(maxsize=None)
def _font(size, latin=False):
    return ImageFont.truetype(LAT if latin else B, size)


@lru_cache(maxsize=None)
def _notdef(size):
    """شكل مربع الحرف الناقص في الخط — بنقارن بيه أي حرف"""
    im = Image.new('L', (size * 3, size * 3), 0)
    ImageDraw.Draw(im).text((size // 2, size // 2), '\ue000', font=_font(size), fill=255)
    return im.tobytes()


@lru_cache(maxsize=None)
def _supported(ch, size):
    """هل الحرف موجود فعلاً في الخط؟ (بنرسمه ونقارن بمربع الحرف الناقص)"""
    if ch.isspace():
        return True
    try:
        im = Image.new('L', (size * 3, size * 3), 0)
        ImageDraw.Draw(im).text((size // 2, size // 2), ch, font=_font(size), fill=255)
        return im.tobytes() != _notdef(size)
    except Exception:
        return True


def clean(text, size=34):
    """يبدّل أو يشيل أي حرف مش مدعوم في الخط."""
    out = []
    for ch in str(text):
        if ch in REPL:
            out.append(REPL[ch])
        elif _supported(ch, size):
            out.append(ch)
        # غير كده: الحرف بيتشال
    t = ''.join(out)
    while '  ' in t:
        t = t.replace('  ', ' ')
    return t.strip()


def F(s):
    return _font(s)


def _len(d, t, f):
    return d.textlength(t, font=f, direction='rtl', language='ar')


def wrap(d, t, f, maxw, maxlines=5):
    """تقسيم عادل للأسطر: يقلل فراغ الأسطر ويحترم الحد الأقصى."""
    words = t.split()
    n = len(words)
    if not n:
        return []
    best = {n: (0, [])}
    for i in range(n - 1, -1, -1):
        cands = []
        for j in range(i + 1, n + 1):
            line = ' '.join(words[i:j])
            if _len(d, line, f) > maxw:
                break
            tail_cost, tail = best.get(j, (None, None))
            if tail_cost is None or len(tail) + 1 > maxlines:
                continue
            slack = maxw - _len(d, line, f)
            cands.append((slack * slack + tail_cost, [line] + tail))
        if cands:
            best[i] = min(cands, key=lambda c: c[0])
    if 0 in best:
        return best[0][1]
    out, cur = [], ''
    for w in t.split():
        c = (cur + ' ' + w).strip()
        if _len(d, c, f) <= maxw:
            cur = c
        else:
            if cur:
                out.append(cur)
            cur = w
    if cur:
        out.append(cur)
    return out[:maxlines]


def _cover_crop(im, w, h, region=0.5, zoom=1.0):
    sw, sh = im.size
    scale = max(w / sw, h / sh) * zoom
    nw, nh = int(sw * scale + 0.5), int(sh * scale + 0.5)
    im = im.resize((nw, nh), Image.LANCZOS)
    left = int((nw - w) * region)
    top = int((nh - h) * 0.5)
    return im.crop((left, top, left + w, top + h))


def _overlay(base):
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for y in range(H):
        t = y / H
        a = (70 + int(t / 0.34 * 60)) if t < 0.34 else (130 + int(min(1.0, (t - 0.34) / 0.66) * 110))
        d.line([(0, y), (W, y)], fill=(2, 12, 28, min(240, a)))
    return Image.alpha_composite(base.convert('RGBA'), ov)


def draw_tags(d, x_right, y, tags, size, color):
    """# و _ بخط لاتيني (الخط العربي مفيهوش الرمزين) والكلمة بالخط العربي."""
    f_ar, f_lat = F(size), _font(int(size * 0.95), latin=True)
    x = x_right
    for tag in tags:
        for i, part in enumerate(str(tag).split('_')):
            part = clean(part, size)
            if not part:
                continue
            d.text((x, y), part, font=f_ar, fill=color, anchor='rm', direction='rtl', language='ar')
            x -= _len(d, part, f_ar)
            if i < len(str(tag).split('_')) - 1:
                d.text((x - 1, y + size * 0.18), '_', font=f_lat, fill=color, anchor='rm')
                x -= d.textlength('_', font=f_lat) + 4
        x -= 3
        d.text((x, y), '#', font=f_lat, fill=color, anchor='rm')
        x -= d.textlength('#', font=f_lat) + 18
    return x


def make_card(path, headline, sub='', date='', tags=(), badge='', badge_color='#c8102e',
              photo=None, region=0.5, zoom=1.0, footer='صفحة عزبة زكي - أخبار الدقهلية'):
    if isinstance(tags, str):
        tags = [t.lstrip('#') for t in tags.split() if t.strip('#')]
    headline, sub, date = clean(headline, 74), clean(sub, 34), clean(date, 40)
    badge = clean(badge, 36)
    tags = [clean(t, 30) for t in tags if clean(t, 30)]

    # 1) الخلفية
    bg = None
    if photo:
        try:
            bg = Image.open(photo).convert('RGB')
        except Exception:
            bg = None
    if bg is None:
        for src in FALLBACKS:
            try:
                bg = Image.open(src).convert('RGB')
                break
            except Exception:
                continue
    if bg is None:
        bg = Image.new('RGB', (W, H), '#001a3f')
    im = _overlay(_cover_crop(bg, W, H, region, zoom).filter(ImageFilter.GaussianBlur(1.6)))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W - 1, H - 1], outline=GOLD, width=5)

    # 2) الشعار + التاريخ
    try:
        lg = Image.open(LOGO).convert('RGBA')
        s = 168 / max(lg.size)
        lg = lg.resize((max(1, int(lg.size[0] * s)), max(1, int(lg.size[1] * s))), Image.LANCZOS)
        im.paste(lg, (40, 36), lg)
    except Exception:
        pass
    if date:
        d.text((W - 44, 96), date, font=F(40), fill='#ffffff', anchor='ra', direction='rtl', language='ar')

    # 3) النصوص من تحت لفوق
    fs, ft, fb = F(34), F(28), F(30)
    foot_y, tag_y, div_y = H - 62, H - 132, H - 186
    if len(sub) > 115:
        cut = sub[:113]
        if ' ' in cut:
            cut = cut[:cut.rfind(' ')]
        sub = cut.rstrip(' .،-') + ' ..'
    sl = wrap(d, sub, fs, W - 200, maxlines=3) if sub else []
    sub_bottom = div_y - 26
    sub_top = sub_bottom - len(sl) * 46
    head_bottom_max = (sub_top - GAP) if sl else (div_y - GAP)

    # 4) العنوان: بينزّل مقاسه لوحده لحد ما يدخل بمسافة مضمونة
    hl, fh, line_h = [], F(74), 96
    for size in (74, 68, 62, 56, 50, 46):
        f = F(size)
        lines = wrap(d, headline, f, W - 132, maxlines=5)
        lh = int(size * 1.3)
        if head_bottom_max - len(lines) * lh >= HEAD_TOP_MIN:
            hl, fh, line_h = lines, f, lh
            break
    if not hl:                                    # أقصى حالة: أصغر مقاس
        f = F(46)
        hl = wrap(d, headline, f, W - 132, maxlines=5)
        fh, line_h = f, 60

    head_top = head_bottom_max - len(hl) * line_h
    if badge:
        bw = int(_len(d, badge, F(36))) + 72
        by = max(206, head_top - 92)
        d.rounded_rectangle([W - 62 - bw, by, W - 62, by + 58], radius=10, fill=badge_color)
        d.text((W - 62 - bw // 2, by + 29), badge, font=F(36), fill='#ffffff', anchor='mm',
               direction='rtl', language='ar')

    y = head_top
    for ln in hl:
        d.text((W - 62, y + line_h // 2), ln, font=fh, fill='#ffffff', anchor='rm',
               direction='rtl', language='ar')
        y += line_h
    y = sub_top
    for ln in sl:
        d.text((W - 66, y + 20), ln, font=fs, fill='#dbe4f0', anchor='rm',
               direction='rtl', language='ar')
        y += 46
    d.line([(62, div_y), (W - 62, div_y)], fill='#4a6a96', width=2)
    if tags:
        draw_tags(d, W - 62, tag_y, tags, 30, '#f9cd4f')
    d.text((62, foot_y), footer, font=fb, fill='#b9c8dd',
           anchor='lm', direction='rtl', language='ar')
    im.convert('RGB').save(path, quality=88, optimize=True)
    return path
