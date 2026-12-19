#!/bin/sh
# نسخة معاينة على الموقع نفسه (noindex، مش في السايت ماب) — تتبني في preview/
set -e
cd "$(dirname "$0")"
PREVIEW=1 python3 build_site.py
git add -f preview
git -c user.email=ezbet-zaki@users.noreply.github.com -c user.name=ezbet-zaki commit -q -m "معاينة: نسخة تجريبية للنشر" || true
git push -q origin main
echo "preview: https://ezbet-zaki.github.io/preview/sports.html"
