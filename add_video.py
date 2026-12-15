#!/usr/bin/env python3
"""يرفع فيديو نشرة رياضة على الموقع ويحطه في الإصدار المطلوب.

الاستخدام:
    python3 add_video.py <مسار الفيديو> <id الإصدار، مثال 2026-12-15>

بيعمل: نسخ الفيديو باسم sports-<id>.mp4، صورة بوستر sports-<id>.jpg،
وتحديث sports.json. بعدها شغّل build_site.py واعمل commit و push.
"""
import json, os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))

def main():
    if len(sys.argv) != 3:
        sys.exit('usage: python3 add_video.py <video> <edition-id>')
    src, eid = sys.argv[1], sys.argv[2]
    if not os.path.exists(src):
        sys.exit('الفيديو مش موجود: %s' % src)
    mp4 = 'sports-%s.mp4' % eid
    jpg = 'sports-%s.jpg' % eid
    shutil.copy2(src, os.path.join(ROOT, mp4))
    # بوستر من فريم عند 3 ثواني (أو أول فريم لو الفيديو أقصر)
    ok = False
    for ss in ('3', '1', '0'):
        r = subprocess.run(['ffmpeg', '-y', '-ss', ss, '-i', src, '-frames:v', '1',
                            '-vf', 'scale=1280:-2', os.path.join(ROOT, jpg)],
                           capture_output=True)
        if r.returncode == 0 and os.path.exists(os.path.join(ROOT, jpg)):
            ok = True
            break
    if not ok:
        jpg = ''
    d = json.load(open(os.path.join(ROOT, 'sports.json'), encoding='utf-8'))
    hit = False
    for ed in d.get('editions', []):
        if ed.get('id') == eid:
            ed['video'] = {'type': 'file', 'url': mp4}
            if jpg:
                ed['video']['poster'] = jpg
            hit = True
    if not hit:
        sys.exit('مفيش إصدار بالـ id: %s' % eid)
    json.dump(d, open(os.path.join(ROOT, 'sports.json'), 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print('done: %s%s' % (mp4, (' + ' + jpg) if jpg else ''))

if __name__ == '__main__':
    main()
