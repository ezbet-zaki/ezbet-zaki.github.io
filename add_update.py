#!/usr/bin/env python3
"""إضافة «تحديث» لمقال موجود بدون ما اللينك يتغير.

مثال:
python add_update.py --id kafr-ghannam-tricycle --at "15 ديسمبر 2026، 1:20 م" \
  --text "المصابون الأربعة خرجوا من المستشفى بعد تحسن حالتهم.|النيابة طلبت تحريات إضافية." --push

- التحديث بيظهر في بلوك «تحديث» فوق المقال، والنص الأصلي بيفضل زي ما هو تحته.
- العنوان واللينك مش بيتغيروش، وdateModified في JSON-LD بياخد وقت التحديث.
- مفيش حاجة بتتحذف.
"""
import argparse, json, os, subprocess, sys, datetime

ROOT = os.path.dirname(os.path.abspath(__file__))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--id', required=True, help='كود الخبر (زاي kafr-ghannam-tricycle)')
    ap.add_argument('--text', required=True, help='فقرات التحديث مفصولة بـ |')
    ap.add_argument('--at', default='', help='وقت التحديث بالعربي، مثال: 15 ديسمبر 2026، 1:20 م')
    ap.add_argument('--title', default='', help='عنوان التحديث (اختياري)')
    ap.add_argument('--push', action='store_true')
    a = ap.parse_args()

    path = os.path.join(ROOT, 'news.json')
    d = json.load(open(path, encoding='utf-8'))
    st = next((x for x in d['stories'] if x['id'] == a.id), None)
    if not st:
        print('مفيش خبر بالكود ده:', a.id)
        return 1

    now = datetime.datetime.now().astimezone()
    at = a.at.strip() or now.strftime('%d/%m/%Y، %I:%M %p').replace('AM', 'ص').replace('PM', 'م')
    paras = [t.strip() for t in a.text.split('|') if t.strip()]
    st.setdefault('updates', []).append({
        'at': at,
        'title': a.title.strip(),
        'iso': now.isoformat(timespec='seconds'),
        'paras': paras,
    })
    json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('اتضاف تحديث للخبر:', a.id, '| عدد التحديثات:', len(st['updates']))

    subprocess.run([sys.executable, os.path.join(ROOT, 'build_site.py')], check=False)

    if a.push:
        subprocess.run(['git', 'add', '-A'], cwd=ROOT, check=False)
        subprocess.run(['git', '-c', 'user.email=ezbet-zaki@users.noreply.github.com',
                        '-c', 'user.name=ezbet-zaki', 'commit', '-q', '-m',
                        'update: %s' % a.id], cwd=ROOT, check=False)
        r = subprocess.run(['git', 'push', 'origin', 'main'], cwd=ROOT, check=False,
                           env=dict(os.environ, GIT_TERMINAL_PROMPT='0'))
        print('push:', 'تم' if r.returncode == 0 else 'فشل — راجع الخطأ')
    return 0


if __name__ == '__main__':
    sys.exit(main())
