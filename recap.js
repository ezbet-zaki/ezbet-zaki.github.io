/* مشغّل فيلم الريكاب في الرئيسية — الصوت مفتوح افتراضيًا، زرار كتم واحد بس، والاختيار محفوظ */
(function () {
  var v = document.getElementById('recapVideo');
  if (!v) return;
  var b = document.getElementById('recapMute');
  var KEY = 'recap-muted';
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  var wantsSound = saved !== '1';   /* مفيش اختيار محفوظ = الزائر عايز صوت */
  var unlocked = false;

  function paint() {
    if (!b) return;
    b.textContent = v.muted ? '\uD83D\uDD07' : '\uD83D\uDD0A';
    b.setAttribute('aria-label', v.muted ? 'شغّل الصوت' : 'اكتم الصوت');
    b.classList.toggle('is-off', v.muted);
  }
  function save(m) { try { localStorage.setItem(KEY, m ? '1' : '0'); } catch (e) {} }
  function play() { var p = v.play(); if (p && p.catch) p.catch(function () {}); return p; }
  var EV = ['click', 'touchstart', 'scroll', 'keydown'];
  function offUnlock() { EV.forEach(function (ev) { window.removeEventListener(ev, unlock, true); }); }
  function unlock() {
    if (unlocked) return;
    unlocked = true; offUnlock();
    if (!wantsSound) { v.muted = true; paint(); return; }
    v.muted = false; play(); paint();
  }

  /* ١) نحاول نشغّل بالصوت من الأول */
  window.__recap = { wantsSound: wantsSound, saved: saved, armed: false, reason: null };
  v.muted = !wantsSound;
  paint();
  var p = play();
  if (p && p.then) p.then(function () { window.__recap.reason = 'played-sound'; }, function (e) { window.__recap.reason = String(e && e.name || e).slice(0, 40); }) .catch(function () {});
  if (p && p.catch) p.catch(function () {
    /* ٢) المتصفح رفض الصوت: نشغّل مكتوم ونفتح الصوت على أول تفاعل من الزائر */
    v.muted = true; paint(); play();
    window.__recap.armed = true;
    if (wantsSound) EV.forEach(function (ev) { window.addEventListener(ev, unlock, true); });
  });

  if (b) b.addEventListener('click', function () {
    unlocked = true; offUnlock();
    v.muted = !v.muted;
    save(v.muted);
    wantsSound = !v.muted;
    play(); paint();
  });
  v.addEventListener('volumechange', paint);
})();
