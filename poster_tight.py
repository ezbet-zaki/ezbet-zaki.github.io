from PIL import Image, ImageDraw, ImageFont

B = '/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf'


def F(s):
    return ImageFont.truetype(B, s)


logo_src = Image.open('logo.png').convert('RGBA')


def w_of(d, t, f):
    return d.textlength(t, font=f, direction='rtl', language='ar')


def balanced_wrap(d, text, f, maxw, maxlines=3):
    """Balanced line breaking: minimise sum of squared slack, last line free."""
    words = text.split()
    n = len(words)
    if n == 0:
        return []
    # cost[i][j] = line of words[i:j]
    best = {n: (0, [])}
    for i in range(n - 1, -1, -1):
        cands = []
        for j in range(i + 1, n + 1):
            line = ' '.join(words[i:j])
            w = w_of(d, line, f)
            if w > maxw:
                break
            lines = 1 + (len(best[j][1]) if j < n else 0)
            if lines > maxlines:
                continue
            tail_cost, tail = best.get(j, (None, None))
            if tail_cost is None:
                continue
            slack = maxw - w
            cost = slack * slack + tail_cost
            cands.append((cost, [line] + tail))
        if cands:
            best[i] = min(cands, key=lambda c: c[0])
    if i := 0:
        pass
    lines = best[0][1] if 0 in best else [text]
    # a line must not start with a bare separator dash: glue it to the previous line
    fixed = []
    for ln in lines:
        if fixed and ln.startswith('- '):
            fixed[-1] = fixed[-1].rstrip() + ' -'
            ln = ln[2:]
        fixed.append(ln)
    return fixed


def poster(path, headline, sub, date, tags, badge='عاجل', badge_color='#c8102e'):
    W = 1080
    fh, fs, ft, fb = F(72), F(34), F(28), F(38)

    tmp = Image.new('RGB', (W, 10))
    d = ImageDraw.Draw(tmp)
    hl = balanced_wrap(d, headline, fh, W - 130, 4)
    sl = balanced_wrap(d, sub, fs, W - 170, 3)
    bw = int(w_of(d, badge, fb)) + 76

    lh, ls, badge_h = 96, 48, 62
    head_h, sub_h = len(hl) * lh, len(sl) * ls

    y = 196 + 40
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
    H = y + 40 + 44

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


D = 'الاثنين 14 ديسمبر 2026'
S = [
    ('poster-bread-price.jpg', 'رغيف الخبز المدعوم مستمر بـ20 قرشًا', 'قرار جديد يحدد تكلفة إنتاج الرغيف بالمخابز البلدية بين 38.61 و45.28 قرشًا', 'عزبة زكي - الدقهلية - الخبز المدعم', 'خدمات', '#0d2a4a'),
    ('poster-livestock-vaccine.jpg', 'تحصين 108 آلاف و672 رأس ماشية بالدقهلية', 'ضد الحمى القلاعية وحمى الوادي المتصدع - عبر 21 إدارة بيطرية', 'عزبة زكي - الدقهلية - الثروة الحيوانية', 'خدمات', '#0d2a4a'),
    ('poster-sherbin-parks.jpg', 'تطوير حدائق شربين بينها الكورنيش', 'الدخول 10 جنيهات للفرد و25 جنيهًا للأسرة', 'عزبة زكي - شربين - خدمات', 'خدمات', '#0d2a4a'),
    ('poster-taxi-meters.jpg', 'مهلة أسبوع لمعايرة عدادات التاكسي في الدقهلية', 'إجراءات قانونية ضد المخالفين وحملات مفاجئة في الشوارع والمواقف لمنع تحصيل مبالغ إضافية', 'عزبة زكي - الدقهلية - المنصورة - التاكسي', 'عاجل', '#c8102e'),
    ('poster-midyear-exams.jpg', 'امتحانات نصف العام تبدأ 9 يناير لصفوف النقل', 'الشهادة الإعدادية من 14 إلى 21 يناير - وحظر الامتحانات يومي 7 و19 يناير', 'عزبة زكي - الدقهلية - تعليم', 'تعليم', '#1f5fa8'),
    ('poster-cold-depression.jpg', 'منخفض بارد يضرب البلاد من الثلاثاء', 'الأربعاء ذروة الأمطار والرياح - وأمطار رعدية غزيرة اليوم على شمال الدقهلية ودمياط', 'عزبة زكي - الدقهلية - الطقس', 'طقس', '#1f5fa8'),
    ('poster-fish-mitghamr.jpg', 'ضبط طن و340 كجم أسماك غير صالحة داخل منشأة غذائية بقرية دماص في ميت غمر', 'الهيئة القومية لسلامة الغذاء تحفظت على الكمية لوجود تغير في خواصها الطبيعية', 'عزبة زكي - الدقهلية - ميت غمر - سلامة الغذاء', 'عاجل', '#c8102e'),
    ('poster-bread-manoura.jpg', 'محافظ الدقهلية يتفقد منافذ الخبز المدعم بالمنصورة رغم سقوط الأمطار', 'متابعة انتظام توزيع الحصص وجودة الخبز ووصوله للمواطنين دون معوقات', 'عزبة زكي - الدقهلية - المنصورة - الخبز المدعم', 'عاجل', '#c8102e'),
    ('poster-league-round11.jpg', 'مواعيد مباريات اليوم في الدوري المصري', 'الأهلي والزمالك وبيراميدز في الجولة 11 - أربع مباريات اليوم الإثنين', 'عزبة زكي - رياضة - الدوري المصري', 'رياضة', '#1f7a4d'),
    ('poster-basket-super.jpg', 'الأهلي والزمالك في كأس السوبر المصري لكرة السلة', 'القمة اليوم في الثامنة مساءً على صالة حسن مصطفى بمدينة 6 أكتوبر', 'عزبة زكي - رياضة - كرة السلة', 'رياضة', '#1f7a4d'),
    ('poster-handball-zamalek.jpg', 'الزمالك يفوز على سيتي كلوب ويصعد لدور الـ16 بكأس مصر لكرة اليد', 'بعد شوط أول انتهى 25-9 على صالة عبد الرحمن فوزي', 'عزبة زكي - رياضة - كرة اليد', 'رياضة', '#1f7a4d'),
    ('poster-egypt-prospects.jpg', 'منتخب مصر يتابع 4 محترفين ومزدوجي جنسية', 'قبل معسكر مارس ومباراتي أنجولا وجنوب السودان في تصفيات أمم أفريقيا 2027', 'عزبة زكي - رياضة - منتخب مصر', 'رياضة', '#1f7a4d'),
    ('poster-women-league.jpg', 'قمة صراع الصدارة في دوري الكرة النسائية', 'الأهلي مع المصري ومسار ضيفًا على الزمالك اليوم في الثانية والنصف عصرًا', 'عزبة زكي - رياضة - الكرة النسائية', 'رياضة', '#1f7a4d'),
    ('poster-volley-linked.jpg', 'انطلاق ذهاب دور الترقي لنهائيات دوري المرتبط للكرة الطائرة', 'طلائع الجيش مع الزهور ومصر للبترول مع القناة اليوم', 'عزبة زكي - رياضة - الكرة الطائرة', 'رياضة', '#1f7a4d'),
]

if __name__ == '__main__':
    for p, h, s, t, b, bc in S:
        print(p, poster(p, h, s, D, t, b, bc))
