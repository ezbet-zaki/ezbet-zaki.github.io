/* لوحة رأس السنة ٢٠٢٦ → ٢٠٢٧ — كرتونية مرسومة (SVG/CSS) على هوية الموقع.
   تظهر مرة واحدة في اليوم لكل زائر، وتختفي لوحدها، وتتوقف تلقائيًا بعد ٣ يناير ٢٠٢٧.
   الصوت: موسيقى وداع قصيرة من تأليفنا + وميض انتقال، ومفيش أي حقوق على أي حد. */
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
    + 'border:2px solid #d19a12;box-shadow:0 18px 50px rgba(0,0,0,.55);padding:16px 14px 12px;text-align:center;color:#fff}'
    + '.ezny27__card:before{content:"";position:absolute;inset:0;background:'
    + 'radial-gradient(circle at 50% -10%,rgba(209,154,18,.28),transparent 60%);pointer-events:none}'
    + '.ezny27__skip,.ezny27__snd{position:absolute;top:10px;border:1px solid rgba(255,255,255,.28);'
    + 'background:rgba(255,255,255,.08);color:#e8eef7;cursor:pointer;z-index:3;border-radius:999px}'
    + '.ezny27__skip{inset-inline-start:10px;font-family:inherit;font-weight:600;font-size:12px;line-height:1;padding:7px 12px}'
    + '.ezny27__snd{inset-inline-end:10px;width:30px;height:30px;display:flex;align-items:center;justify-content:center;padding:0}'
    + '.ezny27__snd svg{width:15px;height:15px;display:block}'
    + '.ezny27__skip:hover,.ezny27__snd:hover{background:rgba(255,255,255,.16)}'
    + '.ezny27__stage{position:relative;height:200px;display:flex;align-items:center;justify-content:center}'
    + '.ezny27__yr{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:8px;'
    + 'font-family:inherit;font-weight:900;font-size:clamp(52px,17vw,78px);line-height:1;letter-spacing:2px}'
    + '.ezny27__yr--old{color:#f4d06f;text-shadow:0 4px 0 rgba(0,0,0,.28)}'
    + '.ezny27__yr--new{color:#fff;text-shadow:0 0 22px rgba(244,208,111,.55),0 4px 0 rgba(0,0,0,.28);opacity:0}'
    + '.ezny27__hand{width:.62em;height:.62em;flex:0 0 auto;transform-origin:70% 88%}'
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
    + '@media(max-width:520px){.ezny27__stage{height:170px}.ezny27__card{padding:14px 12px 10px}}'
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

  var SPK_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" '
    + 'stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.2L12 18V6L7.2 9.5H4z"/>'
    + '<path d="M16.2 8.6a4.6 4.6 0 0 1 0 6.8"/><path d="M18.8 6.2a8 8 0 0 1 0 11.6"/></svg>';
  var SPK_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" '
    + 'stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.2L12 18V6L7.2 9.5H4z"/>'
    + '<path d="M16.5 9.5l5 5"/><path d="M21.5 9.5l-5 5"/></svg>';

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
    box.setAttribute('aria-label', 'وداع ٢٠٢٦ — أهلًا ٢٠٢٧');
    box.innerHTML = '<div class="ezny27__card">'
      + '<button class="ezny27__skip" type="button">تخطي</button>'
      + '<button class="ezny27__snd" type="button" aria-label="تشغيل الصوت" title="الصوت">' + SPK_OFF + '</button>'
      + '<div class="ezny27__stage">'
      + '<div class="ezny27__yr ezny27__yr--old"><span>٢٠٢٦</span>' + HAND + '</div>'
      + '<div class="ezny27__yr ezny27__yr--new"><span>٢٠٢٧</span></div>'
      + sparks()
      + '</div>'
      + '</div>';
    document.body.appendChild(box);

    var closed = false;
    var sndBtn = box.querySelector('.ezny27__snd');

    /* ---------- الصوت ---------- */
    var SND_KEY = 'ezny27snd';
    var sndOff = false;
    try { sndOff = localStorage.getItem(SND_KEY) === 'off'; } catch (e) {}
    var music = null, whoosh = null, unlocked = false, goAt = 0, goFired = false, pendingWhoosh = false;
    var fadeTimer = null, armed = false;

    function mk(src, vol) {
      var a = new Audio(src);
      a.preload = 'auto';
      a.volume = vol;
      a.setAttribute('playsinline', '');
      return a;
    }
    try { music = mk('ny-farewell.mp3', 0); whoosh = mk('ny-whoosh.mp3', 0.55); } catch (e) { music = whoosh = null; }

    function fadeInMusic() {
      if (!music) return;
      if (fadeTimer) clearInterval(fadeTimer);
      var v = music.volume;
      fadeTimer = setInterval(function () {
        v = Math.min(0.42, v + 0.06);
        music.volume = v;
        if (v >= 0.42) { clearInterval(fadeTimer); fadeTimer = null; }
      }, 90);
    }

    function fadeOutMusic(thenPause) {
      if (!music) return;
      if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
      var v = music.volume;
      var t = setInterval(function () {
        v = Math.max(0, v - 0.07);
        music.volume = v;
        if (v <= 0) { clearInterval(t); if (thenPause) { try { music.pause(); } catch (e) {} } }
      }, 60);
    }

    function startMusic() {
      if (!music || sndOff || closed) return;
      try {
        var p = music.play();
        if (p && p.then) {
          p.then(function () { unlocked = true; box.dataset.snd = 'playing'; fadeInMusic(); },
                 function () { box.dataset.snd = 'blocked'; arm(); });
        } else { unlocked = true; box.dataset.snd = 'playing'; fadeInMusic(); }
      } catch (e) { box.dataset.snd = 'blocked'; arm(); }
    }

    function fireWhoosh() {
      if (!whoosh || sndOff || closed) return;
      try { whoosh.currentTime = 0; whoosh.volume = 0.55; whoosh.play().catch(function () {}); } catch (e) {}
    }

    /* المتصفح منع التشغيل التلقائي؟ نشغّل مع أول لمسة أو تمرير، واللوحة مكمّلة عادي */
    function arm() {
      if (armed || unlocked || closed) return;
      armed = true;
      var evs = ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'scroll', 'wheel'];
      function onFirst() {
        evs.forEach(function (ev) { document.removeEventListener(ev, onFirst, true); window.removeEventListener(ev, onFirst, true); });
        armed = false;
        if (closed || sndOff) return;
        unlocked = true;
        startMusic();
        if (pendingWhoosh || (goFired && Date.now() - goAt < 2200)) fireWhoosh();
        pendingWhoosh = false;
        paintSnd();
      }
      evs.forEach(function (ev) { document.addEventListener(ev, onFirst, true); window.addEventListener(ev, onFirst, true); });
    }

    function paintSnd() {
      if (!sndBtn) return;
      var on = !sndOff;
      sndBtn.innerHTML = on ? SPK_ON : SPK_OFF;
      sndBtn.setAttribute('aria-label', on ? 'إيقاف الصوت' : 'تشغيل الصوت');
      sndBtn.style.opacity = on ? '1' : '.72';
      if (!on) box.dataset.snd = 'off';
    }

    if (sndBtn) {
      paintSnd();
      sndBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (sndOff) {
          sndOff = false;
          try { localStorage.setItem(SND_KEY, 'on'); } catch (er) {}
          unlocked = true;
          paintSnd();
          if (music) { try { music.currentTime = 0; } catch (er) {} }
          startMusic();
          if (pendingWhoosh || (goFired && Date.now() - goAt < 2200)) fireWhoosh();
          pendingWhoosh = false;
        } else {
          sndOff = true;
          try { localStorage.setItem(SND_KEY, 'off'); } catch (er) {}
          paintSnd();
          if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
          try { music && music.pause(); whoosh && whoosh.pause(); } catch (er) {}
        }
      });
    }

    function close() {
      if (closed) return;
      closed = true;
      fadeOutMusic(true);
      try { whoosh && whoosh.pause(); } catch (e) {}
      box.classList.add('ez-out');
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 480);
    }
    box.querySelector('.ezny27__skip').addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    /* الموسيقى تبدأ مع ظهور اللوحة (أو مع أول لمسة لو المتصفح منع) */
    if (!sndOff) startMusic();

    setTimeout(function () {
      box.classList.add('go');
      goFired = true;
      goAt = Date.now();
      if (sndOff) return;
      if (unlocked) { setTimeout(fireWhoosh, 0); } else { pendingWhoosh = true; }
    }, reduce ? 0 : 520);

    setTimeout(close, reduce ? 3200 : 5400);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
