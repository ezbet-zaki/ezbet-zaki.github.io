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
})();
