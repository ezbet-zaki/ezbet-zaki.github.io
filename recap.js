/* مشغّل فيلم الريكاب في الرئيسية — صوت/كتم بس، مفيش كنترولز */
(function () {
  var v = document.getElementById('recapVideo');
  if (!v) return;
  var b = document.getElementById('recapMute');
  function paint() {
    if (!b) return;
    b.textContent = v.muted ? '\uD83D\uDD07' : '\uD83D\uDD0A';
    b.setAttribute('aria-label', v.muted ? 'شغّل الصوت' : 'اكتم الصوت');
    b.classList.toggle('is-off', v.muted);
  }
  if (b) {
    b.addEventListener('click', function () {
      v.muted = !v.muted;
      if (!v.muted) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      paint();
    });
  }
  v.addEventListener('volumechange', paint);
  var p = v.play();
  if (p && p.catch) p.catch(function () { v.muted = true; paint(); });
  paint();
})();
