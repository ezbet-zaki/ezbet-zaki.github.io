from PIL import Image, ImageDraw, ImageFont

B = '/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf'


MAP = {'%': '\u066a', '|': '\u060c', '/': '\u060c', '\u2013': '-', '\u2014': '-'}


def fix(t):
    return ''.join(MAP.get(c, c) for c in str(t))


def F(s):
    return ImageFont.truetype(B, s)


logo_src = Image.open('logo.png').convert('RGBA')


def wrap(d, t, f, maxw):
    out = []
    cur = ''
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
    W, H = 1080, 1350
    im = Image.new('RGB', (W, H), '#001a3f')
    d = ImageDraw.Draw(im)
    for i in range(H):
        t = i / H
        d.line([(0, i), (W, i)], fill=(int(8 * t), int(26 + 22 * t), int(63 + 30 * t)))
    d.rectangle([0, 0, W - 1, H - 1], outline='#d19a12', width=5)
    wm = logo_src.copy()
    s = 380 / max(wm.size)
    wm = wm.resize((int(wm.size[0] * s), int(wm.size[1] * s)), Image.LANCZOS)
    a = wm.split()[3].point(lambda v: int(v * 0.22))
    wm.putalpha(a)
    im.paste(wm, ((W - wm.size[0]) // 2, 330), wm)
    for r in (250, 300):
        d.ellipse([W // 2 - r, 470 - r, W // 2 + r, 470 + r], outline='#16365f', width=2)
    lg = logo_src.copy()
    s = 170 / max(lg.size)
    lg = lg.resize((int(lg.size[0] * s), int(lg.size[1] * s)), Image.LANCZOS)
    im.paste(lg, (40, 40), lg)
    d.text((W - 40, 90), fix(date), font=F(42), fill='#ffffff', anchor='ra', direction='rtl', language='ar')
    fh = F(70)
    fs = F(34)
    ft = F(28)
    hl = wrap(d, fix(headline), fh, W - 140)
    sl = wrap(d, fix(sub), fs, W - 220)[:2]
    foot_y = H - 60
    tag_y = H - 130
    div_y = H - 185
    sub_bottom = div_y - 30
    sub_top = sub_bottom - len(sl) * 46
    head_bottom = sub_top - 25
    head_top = head_bottom - len(hl) * 92
    y = head_top
    bw = int(d.textlength(badge, font=F(40), direction='rtl', language='ar')) + 80
    d.rounded_rectangle([W - 70 - bw, y - 105, W - 70, y - 45], radius=10, fill=badge_color)
    d.text((W - 70 - bw // 2, y - 75), badge, font=F(40), fill='#ffffff', anchor='mm', direction='rtl', language='ar')
    for ln in hl:
        d.text((W - 70, y + 46), ln, font=fh, fill='#ffffff', anchor='rm', direction='rtl', language='ar')
        y += 92
    y = sub_top
    for ln in sl:
        d.text((W - 70, y + 20), ln, font=fs, fill='#c9d6e8', anchor='rm', direction='rtl', language='ar')
        y += 46
    d.line([(70, div_y), (W - 70, div_y)], fill='#2a4a76', width=3)
    d.text((W - 70, tag_y), fix(tags), font=ft, fill='#f9cd4f', anchor='rm', direction='rtl', language='ar')
    d.text((70, foot_y), 'صفحة عزبة زكي - أخبار الدقهلية', font=F(30), fill='#9fb3cc', anchor='lm', direction='rtl', language='ar')
    im.save(path, quality=90, optimize=True)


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
for p, h, s, t, b, bc in S:
    poster(p, h, s, D, t, b, bc)
print('regenerated', len(S))
