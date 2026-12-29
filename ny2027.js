/* لوحة رأس السنة ٢٠٢٦ → ٢٠٢٧ — كرتونية مرسومة (SVG/CSS) على هوية الموقع.
   تظهر مرة واحدة في اليوم لكل زائر، وتختفي لوحدها، وتتوقف تلقائيًا بعد ٣ يناير ٢٠٢٧. */
(function () {
  'use strict';

  /* ---------- الفترة المسموح بيها ---------- */
  function cairoDay() {
    try {
      return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
    } catch (e) {
      var d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
  }
  var DAY = cairoDay();
  if (DAY < '2026-12-29' || DAY > '2027-01-03') return;

  /* ---------- مرة واحدة في اليوم ---------- */
  var KEY = 'ezny27';
  try {
    if (localStorage.getItem(KEY) === DAY) return;
    localStorage.setItem(KEY, DAY);
  } catch (e) { /* التخزين مقفول؟ نعرض برضه، بس مش هيفضل مكرر */ }

  var reduce = false;
  try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- الستايل ---------- */
  var css = ''
    + '#ezny27{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;'
    + 'background:rgba(4,16,34,.78);padding:16px;direction:rtl;font-family:inherit;'
    + 'animation:ezny27-in .28s ease-out both}'
    + '#ezny27.ez-out{animation:ezny27-out .45s ease-in both}'
    + '@keyframes ezny27-in{from{opacity:0}to{opacity:1}}'
    + '@keyframes ezny27-out{to{opacity:0;visibility:hidden}}'
    + '.ezny27__card{position:relative;width:min(92vw,430px);border-radius:22px;overflow:hidden;'
    + 'background:linear-gradient(160deg,#0d2a4a 0%,#0b2340 55%,#081a30 100%);'
    + 'border:2px solid #d19a12;box-shadow:0 18px 50px rgba(0,0,0,.55);padding:22px 18px 18px;text-align:center;color:#fff}'
    + '.ezny27__card:before{content:"";position:absolute;inset:0;background:'
    + 'radial-gradient(circle at 50% -10%,rgba(209,154,18,.28),transparent 60%);pointer-events:none}'
    + '.ezny27__skip{position:absolute;inset-inline-start:10px;top:10px;border:1px solid rgba(255,255,255,.28);'
    + 'background:rgba(255,255,255,.08);color:#e8eef7;font-family:inherit;font-weight:600;font-size:12px;line-height:1;padding:7px 12px;border-radius:999px;'
    + 'cursor:pointer;z-index:3}'
    + '.ezny27__skip:hover{background:rgba(255,255,255,.16)}'
    + '.ezny27__stage{position:relative;height:190px;display:flex;align-items:center;justify-content:center}'
    + '.ezny27__yr{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:8px;'
    + 'font-family:inherit;font-weight:900;font-size:clamp(52px,17vw,78px);line-height:1;letter-spacing:2px}'
    + '.ezny27__yr--old{color:#f4d06f;text-shadow:0 4px 0 rgba(0,0,0,.28)}'
    + '.ezny27__yr--new{color:#fff;text-shadow:0 0 22px rgba(244,208,111,.55),0 4px 0 rgba(0,0,0,.28);opacity:0}'
    + '.ezny27__hand{width:.62em;height:.62em;flex:0 0 auto;transform-origin:70% 88%}'
    + '.ezny27__title{margin:2px 0 4px;font-family:inherit;font-weight:800;font-size:17px;line-height:1.5;color:#f4d06f}'
    + '.ezny27__sub{margin:0;font-family:inherit;font-weight:600;font-size:13.5px;line-height:1.7;color:#cddaea}'
    + '.ezny27__spark{position:absolute;color:#f4d06f;font-size:16px;opacity:0}'
    + '@keyframes ezny27-wave{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(16deg)}}'
    + '@keyframes ezny27-bye{0%{transform:translateY(0) rotate(0);opacity:1}'
    + '55%{transform:translateY(-10px) rotate(-6deg);opacity:1}100%{transform:translateY(-70px) rotate(-16deg);opacity:0}}'
    + '@keyframes ezny27-hi{0%{transform:scale(.55);opacity:0}60%{transform:scale(1.08);opacity:1}'
    + '80%{transform:scale(.98)}100%{transform:scale(1);opacity:1}}'
    + '@keyframes ezny27-pop{0%{transform:scale(.2);opacity:0}40%{opacity:1}100%{transform:scale(1.6) translate(var(--dx),var(--dy));opacity:0}}'
    + '.ezny27__yr--old .ezny27__hand{animation:ezny27-wave .55s ease-in-out infinite}'
    + '.ezny27.go .ezny27__yr--old{animation:ezny27-bye .95s ease-in forwards}'
    + '.ezny27.go .ezny27__yr--new{animation:ezny27-hi .8s cubic-bezier(.2,1.4,.4,1) .85s forwards}'
    + '.ezny27.go .ezny27__spark{animation:ezny27-pop 1s ease-out 1.15s forwards}'
    + '@media(max-width:520px){.ezny27__stage{height:160px}.ezny27__card{padding:18px 14px 14px}}'
    + '@media(prefers-reduced-motion:reduce){'
    + '#ezny27,.ezny27__yr,.ezny27__yr--old .ezny27__hand,.ezny27.go .ezny27__yr--old,'
    + '.ezny27.go .ezny27__yr--new,.ezny27.go .ezny27__spark{animation:none !important}'
    + '.ezny27.go .ezny27__yr--old{opacity:0}.ezny27.go .ezny27__yr--new{opacity:1}}';

  var HAND = '<svg class="ezny27__hand" viewBox="0 0 64 64" aria-hidden="true">'
    + '<path d="M22 30V14a5 5 0 0 1 10 0v14" fill="#f7d9a8" stroke="#c99a4a" stroke-width="2.5" stroke-linejoin="round"/>'
    + '<path d="M32 28V12a5 5 0 0 1 10 0v18" fill="#f7d9a8" stroke="#c99a4a" stroke-width="2.5" stroke-linejoin="round"/>'
    + '<path d="M42 30V18a5 5 0 0 1 10 0v20" fill="#f7d9a8" stroke="#c99a4a" stroke-width="2.5" stroke-linejoin="round"/>'
    + '<path d="M22 30c-4-3-9-2-10 3-1 4 1 8 4 11l7 8c3 3 7 5 11 5h5c7 0 13-6 13-13V38" '
    + 'fill="#f7d9a8" stroke="#c99a4a" stroke-width="2.5" stroke-linejoin="round"/>'
    + '<path d="M26 26c4 2 9 2 13 0" stroke="#c99a4a" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    + '</svg>';

  function sparks() {
    var out = '', pos = [[18, 18], [78, 22], [12, 66], [86, 70], [50, 10], [30, 84], [70, 86]];
    for (var i = 0; i < pos.length; i++) {
      var dx = (i % 2 ? 1 : -1) * (10 + (i * 7) % 26);
      out += '<span class="ezny27__spark" style="left:' + pos[i][0] + '%;top:' + pos[i][1] + '%;'
        + '--dx:' + dx + 'px;--dy:-' + (16 + (i * 5) % 24) + 'px;animation-delay:' + (1.15 + i * 0.06) + 's">✦</span>';
    }
    return out;
  }

  function boot() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.id = 'ezny27';
    box.className = 'ezny27';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'كل سنة وأنت طيب — ٢٠٢٧');
    box.innerHTML = '<div class="ezny27__card">'
      + '<button class="ezny27__skip" type="button">تخطي</button>'
      + '<div class="ezny27__stage">'
      + '<div class="ezny27__yr ezny27__yr--old"><span>٢٠٢٦</span>' + HAND + '</div>'
      + '<div class="ezny27__yr ezny27__yr--new"><span>٢٠٢٧</span></div>'
      + sparks()
      + '</div>'
      + '<p class="ezny27__title">كل سنة وأنت طيب 🌟</p>'
      + '<p class="ezny27__sub">سنة عدّت.. وكلنا مع بعض. عقبال ما نفرح بيك السنة الجاية كمان.</p>'
      + '</div>';
    document.body.appendChild(box);

    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      box.classList.add('ez-out');
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 480);
    }
    box.querySelector('.ezny27__skip').addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    setTimeout(function () { box.classList.add('go'); }, reduce ? 0 : 520);
    setTimeout(close, reduce ? 3200 : 5400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
