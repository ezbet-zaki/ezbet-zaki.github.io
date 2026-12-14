from PIL import Image, ImageDraw, ImageFont

B = '/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf'


def F(s):
    return ImageFont.truetype(B, s)


logo_src = Image.open('logo.png').convert('RGBA')


def wrap(d, t, f, maxw):
    out, cur = [], ''
    for w in t.split():
        c = (cur + ' ' + w).strip()
        if d.textlength(c, font=f, direction='rtl', language='ar') <= maxw:
            cur = c
        else:
            if cur:
                out.append(cur)
            cur = w
    if cur:
        out.append(cur)
    return out


def poster(path, headline, sub, date, tags, badge='عاجل', badge_color='#c8102e'):
    """Tight poster: content flows top-down, canvas height fits the content."""
    W = 1080
    fh, fs, ft = F(72), F(34), F(28)
    fb = F(38)

    tmp = Image.new('RGB', (W, 10))
    d = ImageDraw.Draw(tmp)
    hl = wrap(d, headline, fh, W - 130)
    sl = wrap(d, sub, fs, W - 170)[:3]
    bw = int(d.textlength(badge, font=fb, direction='rtl', language='ar')) + 76

    lh, ls = 96, 48
    badge_h = 62
    head_h = len(hl) * lh
    sub_h = len(sl) * ls

    y = 196          # after header rule
    y += 40
    badge_top = y
    y += badge_h + 26
    head_top = y
    y += head_h + 24
    sub_top = y
    y += sub_h + 40
    div_y = y
    y += 36
    tag_y = y
    y += 44 + 30
    foot_y = y
    H = y + 40 + 44   # footer text height + bottom padding

    im = Image.new('RGB', (W, H), '#001a3f')
    d = ImageDraw.Draw(im)
    for i in range(H):
        t = i / H
        d.line([(0, i), (W, i)], fill=(int(6 * t), int(24 + 16 * t), int(58 + 22 * t)))
    d.rectangle([0, 0, W - 1, H - 1], outline='#d19a12', width=5)

    lg = logo_src.copy()
    s = 120 / max(lg.size)
    lg = lg.resize((int(lg.size[0] * s), int(lg.size[1] * s)), Image.LANCZOS)
    im.paste(lg, (48, 44), lg)
    d.text((W - 48, 104), date, font=F(40), fill='#ffffff', anchor='ra', direction='rtl', language='ar')
    d.line([(48, 190), (W - 48, 190)], fill='#d19a12', width=4)

    d.rounded_rectangle([W - 48 - bw, badge_top, W - 48, badge_top + badge_h], radius=8, fill=badge_color)
    d.text((W - 48 - bw // 2, badge_top + badge_h // 2), badge, font=fb, fill='#ffffff', anchor='mm', direction='rtl', language='ar')

    y = head_top
    for ln in hl:
        d.text((W - 48, y + lh // 2), ln, font=fh, fill='#ffffff', anchor='rm', direction='rtl', language='ar')
        y += lh
    y = sub_top
    for ln in sl:
        d.text((W - 48, y + ls // 2), ln, font=fs, fill='#c9d6e8', anchor='rm', direction='rtl', language='ar')
        y += ls
    d.line([(48, div_y), (W - 48, div_y)], fill='#2a4a76', width=3)
    d.text((W - 48, tag_y + 14), tags, font=ft, fill='#f9cd4f', anchor='rm', direction='rtl', language='ar')
    d.text((48, foot_y + 14), 'صفحة عزبة زكي - أخبار الدقهلية', font=F(30), fill='#9fb3cc', anchor='lm', direction='rtl', language='ar')
    im.save(path, quality=90, optimize=True)
    return im.size


if __name__ == '__main__':
    print(poster(
        'poster-bread-price.jpg',
        'رغيف الخبز المدعوم مستمر بـ20 قرشًا',
        'قرار جديد يحدد تكلفة إنتاج الرغيف بالمخابز البلدية بين 38.61 و45.28 قرشًا',
        'الاثنين 14 ديسمبر 2026',
        'عزبة زكي - الدقهلية - الخبز المدعم',
        'خدمات', '#0d2a4a'))
