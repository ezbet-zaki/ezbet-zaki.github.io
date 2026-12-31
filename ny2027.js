/* لوحة رأس السنة ٢٠٢٦ → ٢٠٢٧ — takeover احتفالي كامل الشاشة.
   الشعار القديم يطلع ويختفي، والشعار الجديد ييجي مكانه مع ٢٠٢٧، ومعاها ملحوظة تغيير الشعار.
   بتظهر مع كل فتح للموقع، وبتقفل لوحدها أو بزرار «تخطي»، وبتتشال من الصفحة بعد ما تقفل. */
(function () {
  'use strict';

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

  /* ألوان: برقوقي غامق + دهبي + نبيتي — مفيش أزرق */
  var css = ''
    + '#ezny27{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:hidden;direction:rtl;'
    + 'font-family:inherit;background:'
    + 'radial-gradient(ellipse at 50% 32%,#5d1730 0%,#431024 38%,#2a0916 68%,#17040d 100%);'
    + '-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);animation:ezny27-in .32s ease-out both}'
    + '#ezny27.ez-out{animation:ezny27-out .55s ease-in both}'
    + '@keyframes ezny27-in{from{opacity:0}to{opacity:1}}'
    + '@keyframes ezny27-out{to{opacity:0;visibility:hidden}}'
    /* هالة دهبية + وهج */
    + '.ezny27__glow{position:absolute;width:min(130vw,1000px);height:min(130vw,1000px);border-radius:50%;pointer-events:none;'
    + 'background:radial-gradient(circle,rgba(246,201,100,.26),rgba(246,201,100,.08) 40%,transparent 64%);'
    + 'animation:ezny27-breathe 4s ease-in-out infinite}'
    + '@keyframes ezny27-breathe{0%,100%{transform:scale(.93);opacity:.8}50%{transform:scale(1.07);opacity:1}}'
    + '.ezny27__halo{position:absolute;width:min(56vw,420px);height:min(56vw,420px);border-radius:50%;pointer-events:none;'
    + 'border:1px solid rgba(246,201,100,.28);box-shadow:0 0 60px rgba(246,201,100,.22) inset}'
    /* المسرح */
    + '.ezny27__stage{position:relative;width:min(94vw,900px);height:min(74vh,560px);display:flex;flex-direction:column;'
    + 'align-items:center;justify-content:center;gap:10px}'
    + '.ezny27__logos{position:relative;width:132px;height:132px;flex:0 0 auto}'
    + '.ezny27__logos img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;'
    + 'filter:drop-shadow(0 10px 24px rgba(0,0,0,.55))}'
    + '.ezny27__logo-old{animation:ezny27-oldlogo 2.6s ease-in-out forwards}'
    + '@keyframes ezny27-oldlogo{0%{opacity:0;transform:scale(.72)}14%{opacity:1;transform:scale(1)}'
    + '46%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.66) rotate(-6deg)}}'
    + '.ezny27__logo-new{opacity:0}'
    + '#ezny27.go .ezny27__logo-new{animation:ezny27-newlogo 1s cubic-bezier(.2,1.5,.35,1) 1.55s forwards}'
    + '@keyframes ezny27-newlogo{0%{opacity:0;transform:scale(.4) rotate(-10deg)}60%{opacity:1;transform:scale(1.1) rotate(2deg)}'
    + '100%{opacity:1;transform:scale(1) rotate(0)}}'
    + '.ezny27__ring{position:absolute;inset:-10px;border-radius:50%;border:2px solid rgba(246,201,100,.55);opacity:0}'
    + '#ezny27.go .ezny27__ring{animation:ezny27-ring 1.4s ease-out 1.75s forwards}'
    + '@keyframes ezny27-ring{0%{opacity:.9;transform:scale(.6)}100%{opacity:0;transform:scale(1.5)}}'
    /* الأرقام */
    + '.ezny27__yearwrap{position:relative;height:clamp(120px,26vw,210px);width:100%;display:grid;place-items:center}'
    + '.ezny27__yr{position:absolute;display:flex;align-items:center;justify-content:center;gap:.05em;font-weight:900;'
    + 'font-size:clamp(96px,25vw,196px);line-height:1;letter-spacing:.01em;white-space:nowrap}'
    + '.ezny27__yr--old{color:#f6c964;text-shadow:0 12px 34px rgba(0,0,0,.55)}'
    + '.ezny27__yr--new{color:#fff5e2;opacity:0;text-shadow:0 0 46px rgba(246,201,100,.8),0 0 110px rgba(246,201,100,.4),0 12px 34px rgba(0,0,0,.55)}'
    + '.ezny27__hand{width:.56em;height:.56em;flex:0 0 auto;transform-origin:70% 88%}'
    + '.ezny27__yr--old .ezny27__hand{animation:ezny27-wave .5s ease-in-out infinite}'
    + '@keyframes ezny27-wave{0%,100%{transform:rotate(-10deg)}50%{transform:rotate(18deg)}}'
    + '@keyframes ezny27-bye{0%{transform:translateY(0) rotate(0) scale(1);opacity:1}'
    + '45%{transform:translateY(-24px) rotate(-5deg) scale(1.05);opacity:1}'
    + '100%{transform:translateY(-160px) rotate(-14deg) scale(.8);opacity:0}}'
    + '@keyframes ezny27-hi{0%{transform:scale(.4);opacity:0}55%{transform:scale(1.12);opacity:1}'
    + '78%{transform:scale(.97)}100%{transform:scale(1);opacity:1}}'
    + '#ezny27.go .ezny27__yr--old{animation:ezny27-bye 1s cubic-bezier(.4,0,.6,1) forwards}'
    + '#ezny27.go .ezny27__yr--new{animation:ezny27-hi 1s cubic-bezier(.2,1.5,.35,1) 1.1s forwards}'
    /* الملحوظة */
    + '.ezny27__note{opacity:0;max-width:min(92vw,620px);text-align:center;line-height:1.75;'
    + 'font-size:clamp(13.5px,3.6vw,17px);font-weight:800;color:#ffe9bd;'
    + 'background:linear-gradient(180deg,rgba(246,201,100,.16),rgba(246,201,100,.07));'
    + 'border:1.5px solid rgba(246,201,100,.55);border-radius:16px;padding:11px 18px;'
    + 'box-shadow:0 8px 26px rgba(0,0,0,.35)}'
    + '#ezny27.go .ezny27__note{animation:ezny27-fade .8s ease-out 2.5s forwards}'
    + '@keyframes ezny27-fade{to{opacity:1}}'
    + '.ezny27__note b{color:#fff6e6;font-weight:900}'
    /* كونفيتي وألعاب نارية */
    + '.ezny27__cf{position:absolute;top:-14vh;border-radius:2px;opacity:0;pointer-events:none;'
    + 'animation-name:ezny27-fall;animation-timing-function:linear;animation-iteration-count:infinite}'
    + '@keyframes ezny27-fall{0%{transform:translate3d(0,-14vh,0) rotate(0);opacity:0}'
    + '8%{opacity:.95}92%{opacity:.95}100%{transform:translate3d(var(--dx),118vh,0) rotate(var(--rot));opacity:0}}'
    + '.ezny27__fw{position:absolute;width:6px;height:6px;border-radius:50%;opacity:0;pointer-events:none;'
    + 'background:#fff3d0;animation:ezny27-burst 1.6s ease-out forwards}'
    + '@keyframes ezny27-burst{0%{box-shadow:0 0 0 0 rgba(246,201,100,.9),0 0 14px 6px rgba(246,201,100,.55);opacity:1}'
    + '65%{box-shadow:0 0 0 95px rgba(246,201,100,0),0 0 24px 10px rgba(246,201,100,.2);opacity:.5}'
    + '100%{box-shadow:0 0 0 160px rgba(246,201,100,0);opacity:0}}'
    + '.ezny27__star{position:absolute;color:#f6c964;font-size:18px;opacity:0;pointer-events:none}'
    + '@keyframes ezny27-pop{0%{transform:scale(.2);opacity:0}35%{opacity:1}'
    + '100%{transform:scale(1.6) translate(var(--dx),var(--dy));opacity:0}}'
    + '#ezny27.go .ezny27__star{animation:ezny27-pop 1.3s ease-out 1.5s forwards}'
    /* أزرار */
    + '.ezny27__skip{position:absolute;inset-inline-end:16px;top:16px;z-index:6;border:1px solid rgba(255,255,255,.36);'
    + 'background:rgba(255,255,255,.1);color:#ffeede;font-family:inherit;font-weight:700;font-size:13.5px;line-height:1;'
    + 'padding:10px 16px;border-radius:999px;cursor:pointer;display:inline-flex;align-items:center;gap:7px}'
    + '.ezny27__skip:hover{background:rgba(255,255,255,.2)}'
    + '.ezny27__skip svg{width:12px;height:12px}'
    + '.ezny27__bottom{position:absolute;inset-inline:0;bottom:max(24px,env(safe-area-inset-bottom));display:flex;'
    + 'justify-content:center;z-index:6}'
    + '.ezny27__play{display:inline-flex;align-items:center;gap:9px;border:0;cursor:pointer;font-family:inherit;'
    + 'font-weight:800;font-size:16px;line-height:1;padding:14px 26px;border-radius:999px;'
    + 'background:linear-gradient(180deg,#ffe6a6,#e0a52a);color:#3a0f1d;box-shadow:0 10px 26px rgba(0,0,0,.45)}'
    + '.ezny27__play:hover{filter:brightness(1.07)}'
    + '.ezny27__play svg{width:19px;height:19px;display:block}'
    + '.ezny27__play--idle{animation:ezny27-pulse 1.5s ease-in-out infinite}'
    + '@keyframes ezny27-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}'
    + '.ezny27__play--on{background:rgba(255,255,255,.14);color:#ffeede;border:1px solid rgba(255,255,255,.34);'
    + 'box-shadow:none;font-weight:700;font-size:13.5px;padding:10px 18px}'
    + '@media(max-width:520px){.ezny27__logos{width:104px;height:104px}'
    + '.ezny27__stage{height:min(76vh,600px);gap:6px}'
    + '.ezny27__skip{top:12px;inset-inline-end:12px;font-size:12.5px;padding:9px 14px}'
    + '.ezny27__note{font-size:13px;padding:9px 13px;line-height:1.7}}'
    + '@media(prefers-reduced-motion:reduce){'
    + '.ezny27__glow,.ezny27__cf,.ezny27__fw,.ezny27__play--idle,.ezny27__ring{animation:none !important}'
    + '.ezny27__cf,.ezny27__fw{display:none}'
    + '.ezny27__logo-old{animation:none;opacity:0}'
    + '.ezny27__yr--old .ezny27__hand,#ezny27.go .ezny27__yr--old,#ezny27.go .ezny27__yr--new,'
    + '#ezny27.go .ezny27__star,#ezny27.go .ezny27__logo-new,#ezny27.go .ezny27__note{animation:none !important}'
    + '#ezny27.go .ezny27__yr--old{opacity:0}#ezny27.go .ezny27__yr--new{opacity:1}'
    + '#ezny27.go .ezny27__logo-new{opacity:1}#ezny27.go .ezny27__note{opacity:1}}';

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

  var COLORS = ['#f6c964', '#ffe6a6', '#b3123c', '#ffb3c1', '#ffffff', '#e0a52a'];

  function confetti(n) {
    var out = '';
    for (var i = 0; i < n; i++) {
      var left = (Math.random() * 100).toFixed(2);
      var dur = (3.8 + Math.random() * 3.2).toFixed(2);
      var delay = (Math.random() * 2.6).toFixed(2);
      var dx = (Math.random() * 170 - 85).toFixed(0);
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
    var pos = [[20, 24, 0], [80, 20, 0.22], [50, 12, 0.45], [13, 60, 0.65], [87, 58, 0.85]];
    var out = '';
    for (var i = 0; i < pos.length; i++) {
      out += '<span class="ezny27__fw" style="left:' + pos[i][0] + '%;top:' + pos[i][1] + '%;'
        + 'animation-delay:' + pos[i][2] + 's"></span>';
    }
    return out;
  }
  function stars() {
    var pos = [[16, 24], [84, 28], [10, 66], [90, 70], [50, 8], [28, 82], [72, 84], [36, 14], [64, 18]];
    var out = '';
    for (var i = 0; i < pos.length; i++) {
      var dx = (i % 2 ? 1 : -1) * (16 + (i * 9) % 34);
      out += '<span class="ezny27__star" style="left:' + pos[i][0] + '%;top:' + pos[i][1] + '%;'
        + '--dx:' + dx + 'px;--dy:-' + (20 + (i * 7) % 30) + 'px;animation-delay:' + (1.5 + i * 0.05) + 's">✦</span>';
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
      + (reduce ? '' : confetti(wide ? 48 : 32))
      + (reduce ? '' : fireworks())
      + '<button class="ezny27__skip" type="button">تخطي' + CLOSE_IC + '</button>'
      + '<div class="ezny27__stage">'
      + '<div class="ezny27__logos">'
      + '<span class="ezny27__ring"></span>'
      + '<img class="ezny27__logo-old" src="logo-2026.png" alt="">'
      + '<img class="ezny27__logo-new" src="logo-2027.png" alt="">'
      + '</div>'
      + '<div class="ezny27__yearwrap">'
      + '<div class="ezny27__yr ezny27__yr--old"><span>٢٠٢٦</span>' + HAND + '</div>'
      + '<div class="ezny27__yr ezny27__yr--new"><span>٢٠٢٧</span></div>'
      + '</div>'
      + '<div class="ezny27__note">سيتم تغيير شعار الموقع ابتداءً من <b>١/١/٢٠٢٧</b></div>'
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
    function extend() { if (!closed) scheduleClose(3600); }

    function close() {
      if (closed) return;
      closed = true;
      fadeOutMusic(true);
      try { whoosh && whoosh.pause(); } catch (e) {}
      try { document.documentElement.style.overflow = prevOverflow; } catch (e) {}
      box.classList.add('ez-out');
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 560);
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
    }, reduce ? 0 : 620);

    scheduleClose(reduce ? 4200 : 7600);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
