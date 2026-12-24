/* تثبيت الموقع كتطبيق: بنمسك حدث beforeinstallprompt بدري عشان زرار «تثبيت التطبيق»
   يبقى متاح، وبنعلّم الصفحة إن التثبيت متاح (data-installable) للاختبار وللزرار.
   على الأندرويد الإشعارات مابتشتغلش غير بعد التثبيت، فالجزء ده مهم. */
(function () {
  'use strict';
  var KEY = 'ez:pwa';
  window.__ezInstall = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    window.__ezInstall = e;
    try { document.documentElement.setAttribute('data-installable', '1'); } catch (x) {}
  });

  window.addEventListener('appinstalled', function () {
    window.__ezInstall = null;
    try {
      document.documentElement.removeAttribute('data-installable');
      localStorage.setItem(KEY, '1');
    } catch (x) {}
  });

  /* زرار تثبيت لو حد نده عليه من أي مكان في الموقع */
  window.EZInstall = function () {
    if (!window.__ezInstall) return false;
    try { window.__ezInstall.prompt(); } catch (e) { return false; }
    return true;
  };

  /* زرار التثبيت في صفحة «إشعاراتي» — بيظهر بس لو المتصفح بيسمح بالتثبيت */
  function wireBtn() {
    var b = document.getElementById('ez-install-btn');
    if (!b) return;
    function sync() {
      if (window.__ezInstall) { b.hidden = false; }
      else if (document.documentElement.getAttribute('data-installable')) { b.hidden = false; }
      else { b.hidden = true; }
    }
    b.addEventListener('click', function () {
      if (window.EZInstall && window.EZInstall()) { b.hidden = true; }
    });
    window.addEventListener('beforeinstallprompt', sync);
    window.addEventListener('appinstalled', function () { b.hidden = true; });
    sync();
    setTimeout(sync, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireBtn);
  else wireBtn();
})();
