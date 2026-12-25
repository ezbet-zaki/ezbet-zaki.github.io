# -*- coding: utf-8 -*-
"""يقرأ نص صفحة ترتيب الدوري المصري (اللي بيجي من web_fetch) ويطلع JSON بالترتيب.
الاستخدام: python3 parse_egypt_standings.py /tmp/eg_standings.txt > /tmp/egypt_standings.json"""
import json, re, sys

txt = open(sys.argv[1], encoding='utf-8').read()
lines = [l.strip() for l in txt.split('\n')]
rows, i, n = [], 0, len(lines)
while i < n:
    if re.fullmatch(r'\d{1,2}', lines[i]):
        rank = int(lines[i])
        j = i + 1
        while j < n and not lines[j]:
            j += 1
        if j < n and 'Photos/Team' in lines[j]:
            m = re.search(r'!\[\]\(([^)]+)\)\s*(.+)$', lines[j])
            if m:
                team = m.group(2).strip()
                nums, k = [], j + 1
                while k < n and len(nums) < 9:
                    if re.fullmatch(r'-?\d+', lines[k]):
                        nums.append(int(lines[k]))
                    k += 1
                if len(nums) == 9:
                    played, home, away, won, lost, drawn, gf, ga, pts = nums
                    if rank <= 20 and played == won + drawn + lost:
                        rows.append({'rank': rank, 'team': team, 'played': played, 'won': won,
                                     'drawn': drawn, 'lost': lost, 'gf': gf, 'ga': ga, 'points': pts})
                    i = k
                    continue
    i += 1
# جدول الترتيب الحقيقي هو أول ٢٠ صف — أي صف تاني (جداول فرعية زي آخر ٥ ماتشات) بيتشال
seen, clean = set(), []
for r in rows:   # بترتيب ظهورهم في الصفحة: الجدول الحقيقي بييجي الأول
    if r['team'] in seen:
        continue
    seen.add(r['team'])
    clean.append(r)
clean = clean[:20]
json.dump(clean, open('/dev/stdout', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
