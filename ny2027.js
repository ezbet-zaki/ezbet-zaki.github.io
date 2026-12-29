/* لوحة رأس السنة ٢٠٢٦ → ٢٠٢٧ — takeover احتفالي كامل الشاشة (SVG/CSS + صوت من تأليفنا).
   بتظهر مع كل فتح للموقع، وبتقفل لوحدها أو بزرار «تخطي»، وبتتشال من الصفحة بعد ما تقفل.
   الأرقام عربية-هندية، ومفيش أي صورة أو خط خارجي. */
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

  var reduce = false;
  try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- الستايل ---------- */
  var css = ''
    + '#ezny27{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:hidden;'
    + 'direction:rtl;font-family:inherit;background:'
    + 'radial-gradient(circle at 50% 38%,rgba(26,58,98,.94),rgba(8,22,44,.965) 55%,rgba(2,7,18,.985) 100%);'
    + '-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);animation:ezny27-in .3s ease-out both}'
    + '#ezny27.ez-out{animation:ezny27-out .5s ease-in both}'
    + '@keyframes ezny27-in{from{opacity:0}to{opacity:1}}'
    + '@keyframes ezny27-out{to{opacity:0;visibility:hidden}}'
    /* أشعة ضوء دوّارة */
    /* هالة ذهبية في النص */
    + '.ezny27__glow{position:absolute;width:min(120vw,900px);height:min(120vw,900px);border-radius:50%;pointer-events:none;'
    + 'background:radial-gradient(circle,rgba(244,208,111,.22),rgba(244,208,111,.06) 42%,transparent 66%);'
    + 'animation:ezny27-breathe 3.4s ease-in-out infinite}'
    + '@keyframes ezny27-breathe{0%,100%{transform:scale(.94);opacity:.85}50%{transform:scale(1.06);opacity:1}}'
    /* المسرح */
    + '.ezny27__stage{position:relative;width:min(94vw,860px);height:min(62vh,430px);display:grid;place-items:center}'
    + '.ezny27__brand{position:absolute;top:-46px;left:50%;transform:translateX(-50%);width:74px;height:74px;'
    + 'border-radius:50%;box-shadow:0 8px 26px rgba(0,0,0,.5);opacity:.96}'
    + '.ezny27__yr{position:absolute;display:flex;align-items:center;justify-content:center;gap:.06em;'
    + 'font-weight:900;font-size:clamp(104px,27vw,208px);line-height:1;letter-spacing:.02em;white-space:nowrap}'
    + '.ezny27__yr--old{color:#f4d06f;text-shadow:0 10px 30px rgba(0,0,0,.5)}'
    + '.ezny27__yr--new{color:#fff;opacity:0;'
    + 'text-shadow:0 0 40px rgba(244,208,111,.75),0 0 90px rgba(244,208,111,.35),0 10px 30px rgba(0,0,0,.5)}'
    + '.ezny27__brandline{position:absolute;bottom:14%;left:0;right:0;text-align:center;opacity:0;'
    + 'font-size:15px;font-weight:800;letter-spacing:.22em;color:#f4d06f;text-shadow:0 2px 10px rgba(0,0,0,.6)}'
    + '#ezny27.go .ezny27__brandline{animation:ezny27-fadein .7s ease-out 1.7s forwards}'
    + '@keyframes ezny27-fadein{to{opacity:.95}}'
    + '.ezny27__hand{width:.58em;height:.58em;flex:0 0 auto;transform-origin:70% 88%}'
    + '.ezny27__yr--old .ezny27__hand{animation:ezny27-wave .5s ease-in-out infinite}'
    + '@keyframes ezny27-wave{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(18deg)}}'
    + '@keyframes ezny27-bye{0%{transform:translateY(0) rotate(0) scale(1);opacity:1}'
    + '45%{transform:translateY(-26px) rotate(-5deg) scale(1.04);opacity:1}'
    + '100%{transform:translateY(-150px) rotate(-14deg) scale(.82);opacity:0}}'
    + '@keyframes ezny27-hi{0%{transform:scale(.45);opacity:0}55%{transform:scale(1.12);opacity:1}'
    + '78%{transform:scale(.97)}100%{transform:scale(1);opacity:1}}'
    + '#ezny27.go .ezny27__yr--old{animation:ezny27-bye 1s cubic-bezier(.4,0,.6,1) forwards}'
    + '#ezny27.go .ezny27__yr--new{animation:ezny27-hi .95s cubic-bezier(.2,1.5,.35,1) .95s forwards}'
    /* قصاصات الاحتفال */
    + '.ezny27__cf{position:absolute;top:-14vh;width:9px;height:14px;border-radius:2px;opacity:0;pointer-events:none;'
    + 'animation-name:ezny27-fall;animation-timing-function:linear;animation-iteration-count:infinite}'
    + '@keyframes ezny27-fall{0%{transform:translate3d(0,-14vh,0) rotate(0);opacity:0}'
    + '8%{opacity:.95}92%{opacity:.95}100%{transform:translate3d(var(--dx),118vh,0) rotate(var(--rot));opacity:0}}'
    /* ألعاب نارية */
    + '.ezny27__fw{position:absolute;width:6px;height:6px;border-radius:50%;opacity:0;pointer-events:none;'
    + 'background:#fff6d8;animation:ezny27-burst 1.5s ease-out forwards}'
    + '@keyframes ezny27-burst{0%{box-shadow:0 0 0 0 rgba(244,208,111,.9),0 0 14px 6px rgba(244,208,111,.55);opacity:1}'
    + '65%{box-shadow:0 0 0 90px rgba(244,208,111,0),0 0 22px 10px rgba(244,208,111,.18);opacity:.5}'
    + '100%{box-shadow:0 0 0 150px rgba(244,208,111,0),0 0 0 0 rgba(244,208,111,0);opacity:0}}'
    + '.ezny27__star{position:absolute;color:#f4d06f;font-size:18px;opacity:0;pointer-events:none}'
    + '@keyframes ezny27-pop{0%{transform:scale(.2) translate(0,0);opacity:0}35%{opacity:1}'
    + '100%{transform:scale(1.5) translate(var(--dx),var(--dy));opacity:0}}'
    + '#ezny27.go .ezny27__star{animation:ezny27-pop 1.2s ease-out 1.25s forwards}'
    /* أزرار */
    + '.ezny27__skip{position:absolute;inset-inline-end:16px;top:16px;z-index:6;border:1px solid rgba(255,255,255,.34);'
    + 'background:rgba(255,255,255,.1);color:#eef3fa;font-family:inherit;font-weight:700;font-size:13.5px;line-height:1;'
    + 'padding:10px 16px;border-radius:999px;cursor:pointer;display:inline-flex;align-items:center;gap:7px}'
    + '.ezny27__skip:hover{background:rgba(255,255,255,.2)}'
    + '.ezny27__skip svg{width:12px;height:12px}'
    + '.ezny27__bottom{position:absolute;inset-inline:0;bottom:max(26px,env(safe-area-inset-bottom));display:flex;'
    + 'justify-content:center;z-index:6}'
    + '.ezny27__play{display:inline-flex;align-items:center;gap:9px;border:0;cursor:pointer;font-family:inherit;'
    + 'font-weight:800;font-size:16px;line-height:1;padding:14px 26px;border-radius:999px;'
    + 'background:linear-gradient(180deg,#f7d97e,#d19a12);color:#0b2340;box-shadow:0 10px 26px rgba(0,0,0,.45)}'
    + '.ezny27__play:hover{filter:brightness(1.07)}'
    + '.ezny27__play svg{width:19px;height:19px;display:block}'
    + '.ezny27__play--idle{animation:ezny27-pulse 1.5s ease-in-out infinite}'
    + '@keyframes ezny27-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}'
    + '.ezny27__play--on{background:rgba(255,255,255,.13);color:#e6edf7;border:1px solid rgba(255,255,255,.32);'
    + 'box-shadow:none;font-weight:700;font-size:13.5px;padding:10px 18px}'
    + '@media(max-width:520px){.ezny27__brand{width:60px;height:60px;top:-38px}'
    + '.ezny27__stage{height:min(56vh,340px)}.ezny27__skip{top:12px;inset-inline-end:12px;font-size:12.5px;padding:9px 14px}}'
    + '@media(prefers-reduced-motion:reduce){'
    + '.ezny27__glow,.ezny27__cf,.ezny27__fw,.ezny27__play--idle{animation:none !important}'
    + '.ezny27__cf,.ezny27__fw{display:none}'
    + '.ezny27__yr--old .ezny27__hand,#ezny27.go .ezny27__yr--old,#ezny27.go .ezny27__yr--new,'
    + '#ezny27.go .ezny27__star{animation:none !important}'
    + '#ezny27.go .ezny27__yr--old{opacity:0}#ezny27.go .ezny27__yr--new{opacity:1}}';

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
  var CLOSE_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" '
    + 'aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';

  var COLORS = ['#f4d06f', '#d19a12', '#ffffff', '#8fc0ff', '#ffd76a', '#ff9f68'];

  function confetti(n) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var left = (Math.random() * 100).toFixed(2);
      var dur = (3.6 + Math.random() * 3.2).toFixed(2);
      var delay = (Math.random() * 2.4).toFixed(2);
      var dx = (Math.random() * 160 - 80).toFixed(0);
      var rot = (Math.random() * 900 - 450).toFixed(0);
      var c = COLORS[i % COLORS.length];
      var h = (10 + Math.random() * 10).toFixed(0);
      var w = (6 + Math.random() * 5).toFixed(0);
      out += '<span class="ezny27__cf" style="left:' + left + '%;width:' + w + 'px;height:' + h + 'px;background:' + c
        + ';animation-duration:' + dur + 's;animation-delay:' + delay + 's;--dx:' + dx + 'px;--rot:' + rot + 'deg"></span>';
    }
    return out;
  }

  function fireworks() {
    var pos = [[22, 26, 0], [78, 22, 0.25], [50, 14, 0.5], [14, 62, 0.7], [86, 60, 0.85]];
    var out = '';
    for (var i = 0; i < pos.length; i++) {
      out += '<span class="ezny27__fw" style="left:' + pos[i][0] + '%;top:' + pos[i][1] + '%;'
        + 'animation-delay:' + pos[i][2] + 's"></span>';
    }
    return out;
  }

  function stars() {
    var pos = [[16, 22], [84, 26], [10, 68], [90, 72], [50, 8], [28, 84], [72, 86], [36, 12], [64, 16]];
    var out = '';
    for (var i = 0; i < pos.length; i++) {
      var dx = (i % 2 ? 1 : -1) * (16 + (i * 9) % 34);
      out += '<span class="ezny27__star" style="left:' + pos[i][0] + '%;top:' + pos[i][1] + '%;'
        + '--dx:' + dx + 'px;--dy:-' + (20 + (i * 7) % 30) + 'px;animation-delay:' + (1.25 + i * 0.05) + 's">✦</span>';
    }
    return out;
  }

  function boot() {
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var wide = window.innerWidth > 560;
    var box = document.createElement('div');
    box.id = 'ezny27';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'وداع ٢٠٢٦ — أهلًا ٢٠٢٧');
    box.innerHTML = '<div class="ezny27__glow"></div>'
      + (reduce ? '' : confetti(wide ? 46 : 30))
      + (reduce ? '' : fireworks())
      + '<button class="ezny27__skip" type="button">تخطي' + CLOSE_IC + '</button>'
      + '<div class="ezny27__stage">'
      + '<img class="ezny27__brand" src="logo.png" alt="" aria-hidden="true">'
      + '<div class="ezny27__yr ezny27__yr--old"><span>٢٠٢٦</span>' + HAND + '</div>'
      + '<div class="ezny27__yr ezny27__yr--new"><span>٢٠٢٧</span></div>'
      + '<div class="ezny27__brandline">موقع عزبة زكي</div>'
      + (reduce ? '' : stars())
      + '</div>'
      + '<div class="ezny27__bottom">'
      + '<button class="ezny27__play" type="button">' + SPK_OFF + '<span>شغّل الصوت</span></button>'
      + '</div>';
    document.body.appendChild(box);

    var closed = false;
    var prevOverflow = '';
    try { prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    var sndBtn = box.querySelector('.ezny27__play');
    var closeTimer = null;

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

    function paintSnd() {
      if (!sndBtn) return;
      var playing = !sndOff && unlocked;
      sndBtn.innerHTML = (playing ? SPK_ON : SPK_OFF)
        + '<span>' + (playing ? 'الصوت شغّال — اسكته' : 'شغّل الصوت') + '</span>';
      sndBtn.setAttribute('aria-label', playing ? 'إيقاف الصوت' : 'تشغيل الصوت');
      sndBtn.className = 'ezny27__play' + (playing ? ' ezny27__play--on' : (sndOff ? '' : ' ezny27__play--idle'));
      if (sndOff) box.dataset.snd = 'off';
    }

    function startMusic() {
      if (!music || sndOff || closed) return;
      try {
        var p = music.play();
        if (p && p.then) {
          p.then(function () { unlocked = true; box.dataset.snd = 'playing'; fadeInMusic(); paintSnd(); },
                 function () { box.dataset.snd = 'blocked'; arm(); paintSnd(); });
        } else { unlocked = true; box.dataset.snd = 'playing'; fadeInMusic(); paintSnd(); }
      } catch (e) { box.dataset.snd = 'blocked'; arm(); paintSnd(); }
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
        if (pendingWhoosh || (goFired && Date.now() - goAt < 2600)) fireWhoosh();
        pendingWhoosh = false;
      }
      evs.forEach(function (ev) { document.addEventListener(ev, onFirst, true); window.addEventListener(ev, onFirst, true); });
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
          if (pendingWhoosh || (goFired && Date.now() - goAt < 2600)) fireWhoosh();
          pendingWhoosh = false;
          extend();
        } else {
          sndOff = true;
          try { localStorage.setItem(SND_KEY, 'off'); } catch (er) {}
          paintSnd();
          if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
          try { music && music.pause(); whoosh && whoosh.pause(); } catch (er) {}
        }
      });
    }

    function scheduleClose(ms) {
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(close, ms);
    }
    function extend() {
      if (closed) return;
      scheduleClose(3400);
    }

    function close() {
      if (closed) return;
      closed = true;
      fadeOutMusic(true);
      try { whoosh && whoosh.pause(); } catch (e) {}
      try { document.documentElement.style.overflow = prevOverflow; } catch (e) {}
      box.classList.add('ez-out');
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 520);
    }

    box.querySelector('.ezny27__skip').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    if (!sndOff) startMusic();

    setTimeout(function () {
      box.classList.add('go');
      goFired = true;
      goAt = Date.now();
      if (sndOff) return;
      if (unlocked) { setTimeout(fireWhoosh, 0); } else { pendingWhoosh = true; }
    }, reduce ? 0 : 700);

    scheduleClose(reduce ? 3600 : 7200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
