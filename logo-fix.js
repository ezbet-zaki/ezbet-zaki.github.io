/* أي شعار نادي مش بيتحمّل → بادج بأول حرفين من اسم الفريق (مش علامة استفهام) */
(function () {
  'use strict';
  function initials(name) {
    var w = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!w.length) return '؟';
    if (w.length === 1) return w[0].slice(0, 2);
    return w[0].slice(0, 1) + w[1].slice(0, 1);
  }
  function teamNameOf(img) {
    var cell = img.closest ? img.closest('.tcell, .mp__team, .lvc__t, .sbr__team, a.mt, li, div') : null;
    var n = cell ? cell.querySelector('.tname, .mp__name, .lvc__name, .sbr__name') : null;
    return n ? n.textContent : (img.getAttribute('alt') || '');
  }
  function swap(img) {
    if (!img || img.dataset.logoFixed === '1') return;
    img.dataset.logoFixed = '1';
    var s = document.createElement('span');
    s.className = (img.className || 'tlogo') + ' tlogo--ph';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = initials(teamNameOf(img));
    if (img.parentNode) img.parentNode.replaceChild(s, img);
  }
  /* بادج ظهر بـ«؟» لأن الاسم مكانش متمرر → نجيبه من اسم الفريق اللي جنبه */
  function fixQuestionBadges() {
    var ph = document.querySelectorAll('.tlogo--ph, .mp__logo--ph, .lvc__lg--ph');
    for (var i = 0; i < ph.length; i++) {
      var s = ph[i], txt = (s.textContent || '').trim();
      if (txt !== '؟' && txt !== '?' && txt !== '') continue;
      var cell = s.parentNode;
      var nm = cell ? cell.querySelector('.tname, .mp__name, .lvc__name, .sbr__name') : null;
      if (nm && nm.textContent.trim()) s.textContent = initials(nm.textContent);
    }
  }
  function sweep() {
    var list = document.querySelectorAll('img.tlogo, img.mp__logo, img.lvc__lg');
    for (var i = 0; i < list.length; i++) {
      var img = list[i];
      if (img.complete && img.naturalWidth === 0) swap(img);
    }
    fixQuestionBadges();
  }
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && /tlogo|mp__logo|lvc__lg/.test(t.className || '')) swap(t);
  }, true);
  sweep();
  setInterval(sweep, 2500);
  document.addEventListener('DOMContentLoaded', sweep);
})();
