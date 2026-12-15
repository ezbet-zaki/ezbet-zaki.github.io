#!/usr/bin/env python3
"""صورة هيدر مصممة لكل خبر — 1080×1350 (4:5).

الستايل: صورة حقيقية خلفية + طبقة تعتيم كحلي متدرجة + إطار دهبي + شعار الصفحة
+ بادج القسم + عنوان كبير + سطر توضيحي + تاريخ + هاشتاجات.

الاستخدام من سكربت تاني:
    from card_maker import make_card
    make_card('poster-x.jpg', title, excerpt, date, tags, badge, color, photo='photo-x.jpg')
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter

B = '/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf'
NAVY = (0, 26, 63)
GOLD = '#d19a12'
LOGO = 'logo.png'
LAT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
# صور حقيقية للقرية بتستخدم كخلفية لما الخبر نفسه مالوش صورة
FALLBACKS = ['hdr-start.jpg', 'hdr-end.jpg']

W, H = 1080, 1350


def F(s):
    return ImageFont.truetype(B, s)


def _len(d, t, f):
    return d.textlength(t, font=f, direction='rtl', language='ar')


def wrap(d, t, f, maxw, maxlines=5):
    """تقسيم عادل للأسطر: يقلل فراغ آخر سطر ويحترم الحد الأقصى للأسطر."""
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
            if tail_cost is None:
                continue
            if len(tail) + 1 > maxlines:
                continue
            slack = maxw - _len(d, line, f)
            cands.append((slack * slack + tail_cost, [line] + tail))
        if cands:
            best[i] = min(cands, key=lambda c: c[0])
    if 0 in best:
        return best[0][1]
    # لو النص طويل زيادة ومش داخل في عدد الأسطر المسموح: تقسيم جشع ونقص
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
    """قص لتغطية المقاس مع الحفاظ على النسبة، مع إمكانية اختيار منطقة أفقية وتقريب."""
    sw, sh = im.size
    scale = max(w / sw, h / sh) * zoom
    nw, nh = int(sw * scale + 0.5), int(sh * scale + 0.5)
    im = im.resize((nw, nh), Image.LANCZOS)
    left = int((nw - w) * region)
    top = int((nh - h) * 0.5)
    return im.crop((left, top, left + w, top + h))


def _overlay(base):
    """تعتيم متدرج من فوق لتحت عشان العنوان يبان."""
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for y in range(H):
        t = y / H
        if t < 0.34:
            a = 70 + int(t / 0.34 * 60)
        else:
            a = 130 + int(min(1.0, (t - 0.34) / 0.66) * 110)
        d.line([(0, y), (W, y)], fill=(2, 12, 28, min(240, a)))
    return Image.alpha_composite(base.convert('RGBA'), ov)


def draw_tags(d, x_right, y, tags, size, color):
    """هاشتاجات: علامة # والشرطة _ بخط لاتيني والكلمة بالخط العربي (الخط العربي مفيهوش # ولا _)."""
    f_ar = F(size)
    f_lat = ImageFont.truetype(LAT, int(size * 0.95))
    x = x_right
    for tag in tags:
        # نقسم الكلمة على الشرطات ونرسم كل جزء بالخط العربي والشرطة بالخط اللاتيني
        parts = tag.split('_')
        # من اليمين للشمال: أول جزء على اليمين
        for i, part in enumerate(parts):
            w = _len(d, part, f_ar)
            d.text((x, y), part, font=f_ar, fill=color, anchor='rm', direction='rtl', language='ar')
            x -= w
            if i < len(parts) - 1:
                d.text((x - 1, y + size * 0.18), '_', font=f_lat, fill=color, anchor='rm')
                x -= d.textlength('_', font=f_lat) + 4
        x -= 3
        d.text((x, y), '#', font=f_lat, fill=color, anchor='rm')
        x -= d.textlength('#', font=f_lat) + 18
    return x


_BAD = {'«': '', '»': '', '…': '..', '•': '-', '\u200f': '', '\u200e': ''}


def _clean(t):
    """شيل الرموز اللي الخط العربي مفيهاش (بتطلع مربع فاضي)."""
    for k, v in _BAD.items():
        t = str(t).replace(k, v)
    return t.strip()


def make_card(path, headline, sub='', date='', tags=(), badge='', badge_color='#c8102e',
              photo=None, region=0.5, zoom=1.0):
    headline, sub, date = _clean(headline), _clean(sub), _clean(date)
    if isinstance(tags, str):
        tags = [t.lstrip('#') for t in tags.split() if t.strip('#')]
    # 1) الخلفية: صورة الخبر، وإلا صورة حقيقية من صور القرية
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
    im = _cover_crop(bg, W, H, region, zoom)
    im = im.filter(ImageFilter.GaussianBlur(1.6))
    im = _overlay(im)
    d = ImageDraw.Draw(im)

    # 2) الإطار الدهبي
    d.rectangle([0, 0, W - 1, H - 1], outline=GOLD, width=5)

    # 3) الشعار + التاريخ فوق
    try:
        lg = Image.open(LOGO).convert('RGBA')
        s = 168 / max(lg.size)
        lg = lg.resize((max(1, int(lg.size[0] * s)), max(1, int(lg.size[1] * s))), Image.LANCZOS)
        im.paste(lg, (40, 36), lg)
    except Exception:
        pass
    if date:
        d.text((W - 44, 96), date, font=F(40), fill='#ffffff', anchor='ra',
               direction='rtl', language='ar')

    # 4) النصوص من تحت لفوق
    fh, fs, ft, fb = F(74), F(34), F(28), F(30)
    foot_y, tag_y, div_y = H - 62, H - 132, H - 186
    hl = wrap(d, headline, fh, W - 132, maxlines=4)
    if sub and len(sub) > 115:
        sub = sub[:113].rstrip() + ' ..'
    sl = wrap(d, sub, fs, W - 200, maxlines=3) if sub else []
    sub_bottom = div_y - 26
    sub_top = sub_bottom - len(sl) * 46
    head_bottom = (sub_top - 24) if sl else (div_y - 30)
    head_top = head_bottom - len(hl) * 96

    # بادج القسم
    if badge:
        bw = int(_len(d, badge, F(36))) + 72
        by = max(200, head_top - 92)
        d.rounded_rectangle([W - 62 - bw, by, W - 62, by + 58], radius=10, fill=badge_color)
        d.text((W - 62 - bw // 2, by + 29), badge, font=F(36), fill='#ffffff', anchor='mm',
               direction='rtl', language='ar')

    # العنوان
    y = head_top
    for ln in hl:
        d.text((W - 62, y + 48), ln, font=fh, fill='#ffffff', anchor='rm',
               direction='rtl', language='ar')
        y += 96
    # السطر التوضيحي
    y = sub_top
    for ln in sl:
        d.text((W - 66, y + 20), ln, font=fs, fill='#dbe4f0', anchor='rm',
               direction='rtl', language='ar')
        y += 46
    # الخط الفاصل + الهاشتاجات + الفوتر
    d.line([(62, div_y), (W - 62, div_y)], fill='#4a6a96', width=2)
    if tags:
        draw_tags(d, W - 62, tag_y, tags, 30, '#f9cd4f')
    d.text((62, foot_y), 'صفحة عزبة زكي - أخبار الدقهلية', font=fb, fill='#b9c8dd',
           anchor='lm', direction='rtl', language='ar')
    im.convert('RGB').save(path, quality=88, optimize=True)
    return path
