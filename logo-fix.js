/* أي شعار نادي مش بيتحمّل → بادج بأول حرفين من اسم الفريق (مش علامة استفهام) */
(function () {
  'use strict';
  function clean(name) {
    return String(name || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/[\u0629]/g, '\u0647')
      .replace(/[.,()\[\]\u060C:;\-\u2013\u2014]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function wordInit(w) {
    var x = String(w || '').replace(/^ال/, '');
    if (!x) x = String(w || '');
    return x.charAt(0);
  }
  function initials(name) {
    var s = clean(name);
    if (!s) return '';
    var w = s.split(' ').filter(function (x) { return x.length > 1 || /[A-Za-z0-9]/.test(x); });
    if (!w.length) w = s.split(' ');
    if (w.length === 1) {
      var one = w[0].replace(/^ال/, '') || w[0];
      return one.slice(0, 2);
    }
    return wordInit(w[0]) + wordInit(w[1]);
  }
  function nameNear(el) {
    var n = el, hops = 0;
    while (n && hops < 4) {
      var t = n.querySelector ? n.querySelector('.tname, .mp__name, .lvc__name, .sbr__name') : null;
      if (t && t.textContent.trim()) return t.textContent.trim();
      n = n.parentNode; hops++;
    }
    return '';
  }
  function teamNameOf(img) {
    var nm = img.getAttribute('data-nm') || '';
    if (clean(nm)) return nm;
    return nameNear(img.parentNode) || img.getAttribute('alt') || '';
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
      var nmTxt = nameNear(s.parentNode);
      var ini = nmTxt ? initials(nmTxt) : '';
      if (ini) s.textContent = ini;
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
