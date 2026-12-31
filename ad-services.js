/* إعلان فيديو «خدمات البلد» — يظهر فوق الموقع أول ما الزائر يفتح أي صفحة،
   وبيرجع يظهر تاني بعد فترة (AD_EVERY_MIN). بيتقفل بالضغط على ✕ أو بره الكارت أو Esc.
   الفيديو مش بيتحمّل غير لما الإعلان يظهر فعلاً (preload=none) عشان الصفحة تفتح بسرعة.
   لو الفيديو مش موجود أو النت قطع، الإعلان بيختفي لوحده ومش بيكسر الصفحة.
   النسخة في build_site.py (shell) وبتتغير لوحدها مع أي تعديل هنا (bust_assets). */
(function () {
  'use strict';
  if (window.__ezAdServices) return;
  window.__ezAdServices = true;

  /* ===== الإعدادات ===== */
  var AD_EVERY_MIN = 30;          /* كل قد إيه الإعلان يرجع يظهر لنفس الجهاز */
  var FIRST_DELAY_MS = 1200;      /* استنى شوية بعد ما الصفحة تفتح */
  var VIDEO = 'ad-services-720.mp4';
  var POSTER = 'ad-services-poster.jpg';
  /* مفتاح الإصدار الجديد: غيّرناه عشان أي جهاز فيه timestamp قديم من النسخة
     القديمة يبدأ نضيف ويشوف الإعلان على طول. تغييره تاني = الإعلان يرجع للكل. */
  var KEY = 'ez_ad_services_seen_v2';

  function lastSeen() {
    try { return parseInt(localStorage.getItem(KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }
  function markSeen() {
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
  }

  /* ممنوع يظهر أكتر من مرة في نفس فتحة الصفحة */
  if (window.__ezAdShown) return;
  if (Date.now() - lastSeen() < AD_EVERY_MIN * 60 * 1000) return;

  var css = ''
    + '#ezad{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;'
    + 'background:rgba(0,10,26,.86);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);'
    + 'direction:rtl;font-family:Cairo,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;'
    + 'animation:ezad-in .25s ease-out both;padding:14px}'
    + '@keyframes ezad-in{from{opacity:0}to{opacity:1}}'
    + '#ezad.ezad--out{animation:ezad-out .2s ease-in both}'
    + '@keyframes ezad-out{to{opacity:0}}'
    + '.ezad__card{position:relative;width:min(92vw,400px);max-height:88vh;border-radius:18px;overflow:hidden;'
    + 'background:#001a3f;border:2px solid #d19a12;box-shadow:0 18px 50px rgba(0,0,0,.55);display:flex;flex-direction:column}'
    + '.ezad__video{display:block;width:100%;height:auto;max-height:88vh;background:#001a3f;object-fit:contain}'
    + '.ezad__badge{position:absolute;top:10px;right:10px;z-index:3;background:#d19a12;color:#001a3f;'
    + 'font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;pointer-events:none}'
    + '.ezad__close{position:absolute;top:8px;left:8px;z-index:4;width:38px;height:38px;border:0;border-radius:50%;'
    + 'background:rgba(0,10,26,.78);color:#fff;font-size:22px;line-height:1;cursor:pointer;display:grid;place-items:center;'
    + 'box-shadow:0 2px 8px rgba(0,0,0,.4)}'
    + '.ezad__close:active{transform:scale(.94)}'
    + '.ezad__sound{position:absolute;bottom:52px;right:10px;z-index:4;border:0;border-radius:999px;'
    + 'background:rgba(0,10,26,.82);color:#fff;font:700 13px Cairo,system-ui,sans-serif;padding:8px 14px;cursor:pointer}'
    + '.ezad__skip{position:absolute;bottom:12px;left:50%;transform:translateX(-50%);z-index:4;border:0;background:none;'
    + 'color:#cfe0f5;font:600 13px Cairo,system-ui,sans-serif;cursor:pointer;text-decoration:underline;padding:6px 10px}'
    + '.ezad__card video::-webkit-media-controls-panel{background:linear-gradient(transparent,rgba(0,10,26,.6))}'
    + '@media (max-width:420px){.ezad__card{width:min(96vw,400px)}}'
    + '@media (prefers-reduced-motion:reduce){#ezad,#ezad.ezad--out{animation:none}}';

  function build() {
    var st = document.createElement('style');
    st.id = 'ezad-css';
    st.textContent = css;
    document.head.appendChild(st);

    var wrap = document.createElement('div');
    wrap.id = 'ezad';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'إعلان — خدمات البلد');

    var card = document.createElement('div');
    card.className = 'ezad__card';
    /* البوستر خلفية للكارت عشان الإعلان يبان فورًا قبل ما الفيديو يجهز (نت بطيء) */
    card.style.backgroundImage = 'url("' + POSTER + '")';
    card.style.backgroundSize = 'contain';
    card.style.backgroundPosition = 'center';
    card.style.backgroundRepeat = 'no-repeat';
    card.style.minHeight = '220px';

    var vid = document.createElement('video');
    vid.className = 'ezad__video';
    vid.poster = POSTER;
    vid.preload = 'none';
    vid.muted = true;
    vid.playsInline = true;
    vid.setAttribute('playsinline', '');
    vid.setAttribute('webkit-playsinline', '');
    vid.controls = true;
    vid.setAttribute('controlsList', 'nodownload');
    vid.style.background = 'transparent';

    var badge = document.createElement('span');
    badge.className = 'ezad__badge';
    badge.textContent = 'إعلان';

    var close = document.createElement('button');
    close.className = 'ezad__close';
    close.type = 'button';
    close.setAttribute('aria-label', 'قفل الإعلان');
    close.innerHTML = '&times;';

    var sound = document.createElement('button');
    sound.className = 'ezad__sound';
    sound.type = 'button';
    sound.textContent = '🔊 تشغيل الصوت';

    var skip = document.createElement('button');
    skip.className = 'ezad__skip';
    skip.type = 'button';
    skip.textContent = 'تخطي الإعلان';

    card.appendChild(vid);
    card.appendChild(badge);
    card.appendChild(close);
    card.appendChild(sound);
    card.appendChild(skip);
    wrap.appendChild(card);
    document.body.appendChild(wrap);

    /* الصوت بيتفتح بزرار — المتصفحات بتمنع الصوت التلقائي */
    sound.addEventListener('click', function () {
      vid.muted = false;
      vid.volume = 1;
      try { vid.play(); } catch (e) {}
      sound.style.display = 'none';
    });

    /* remember=false معناها اقفل من غير ما تسجّل إن الزائر شاف الإعلان
       (الفيديو فشل أو اتأخر) — عشان الإعلان يفضل يظهر في الزيارة اللي بعدها */
    function shut(remember) {
      if (remember !== false) markSeen();
      try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e) {}
      wrap.classList.add('ezad--out');
      setTimeout(function () {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        if (st.parentNode) st.parentNode.removeChild(st);
      }, 220);
      document.removeEventListener('keydown', onKey);
    }
    function onKey(ev) {
      if (ev.key === 'Escape' || ev.keyCode === 27) shut();
    }

    close.addEventListener('click', shut);
    skip.addEventListener('click', shut);
    wrap.addEventListener('click', function (ev) { if (ev.target === wrap) shut(); });
    document.addEventListener('keydown', onKey);

    /* لو الفيديو مش قادر يتحمّل، الإعلان يختفي بدل ما يفضل مربع فاضي */
    vid.addEventListener('error', function () { shut(false); });
    /* خلص؟ نقفل بعد لحظة قصيرة */
    vid.addEventListener('ended', function () { setTimeout(shut, 600); });

    vid.src = VIDEO;
    try { vid.play(); } catch (e) {}
    window.__ezAdShown = true;

    /* لو الفيديو اتأخر أكتر من ١٢ ثانية (نت بطيء)، نقفل الإعلان بدل ما الزائر يتحبس
       قدام شاشة مضببة — البوستر بيبان فورًا وزرار القفل شغال من أول لحظة. */
    setTimeout(function () {
      if (vid.readyState < 2 && document.getElementById('ezad')) {
        try { shut(false); } catch (e) {}
      }
    }, 12000);
    try { close.focus({ preventScroll: true }); } catch (e) {}
  }

  function start() {
    if (document.getElementById('ezad')) return;
    setTimeout(function () {
      if (document.getElementById('ezad')) return;
      try { build(); } catch (e) { /* أسوأ حالة: الصفحة تكمل عادي */ }
    }, FIRST_DELAY_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
