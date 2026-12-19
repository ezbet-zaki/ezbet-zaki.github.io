/* زرار عائم لتفعيل الإشعارات — بيظهر بس للزائر اللي مش مفعّل، وبيعمل حاجة ظاهرة في كل الحالات */
(function () {
  'use strict';
  if (/follow\.html$/.test(location.pathname)) return;
  var el = null, panel = null, done = false;

  function hide() { if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }

  function perm() {
    try { return (window.Notification && Notification.permission) || 'unsupported'; } catch (e) { return 'unsupported'; }
  }

  function isOn(OS) {
    try {
      if (perm() === 'granted') return true;
      var s = OS && OS.User && OS.User.PushSubscription;
      if (s && s.optedIn === true) return true;
      if (s && s.id) return true;
      if (OS && OS.Notifications && OS.Notifications.permission === true) return true;
    } catch (e) {}
    return false;
  }

  function closePanel() { if (panel && panel.parentNode) panel.parentNode.removeChild(panel); panel = null; }

  function showPanel(kind) {
    closePanel();
    panel = document.createElement('div');
    panel.className = 'eznf__panel';
    var body = '';
    if (kind === 'denied') {
      body = '<b>الإشعارات مقفولة من إعدادات كروم</b>' +
        '<p>عشان تفتحها من الموبايل:</p>' +
        '<p>١. دوس على <b>علامة القفل</b> اللي جنب عنوان الموقع.<br>٢. اختار <b>الإشعارات</b>.<br>٣. اختار <b>السماح</b>.<br>٤. اعمل تحديث للصفحة.</p>' +
        '<p>ولو مش لاقي الخيار: كروم ← الإعدادات ← إعدادات المواقع ← الإشعارات ← دوّر على ezbet-zaki.github.io واسمح لها.</p>' +
        '<a class="eznf__more" href="follow.html">صفحة متابعاتي فيها التفاصيل</a>';
    } else if (kind === 'unsupported') {
      body = '<b>المتصفح ده مش بيدعم الإشعارات</b><p>جرّب كروم على أندرويد، أو سفاري على آيفون iOS 16.4 أو أحدث بعد إضافة الموقع للشاشة الرئيسية.</p>';
    } else {
      body = '<b>الإشعارات مفعّلة ✅</b><p>هتوصلك أخبار وماتشات عزبة زكي أول ما تنزل.</p>';
    }
    panel.innerHTML = body + '<button type="button" class="eznf__x" aria-label="إغلاق">×</button>';
    panel.querySelector('.eznf__x').addEventListener('click', closePanel);
    document.body.appendChild(panel);
  }

  function show() {
    if (el || done) return;
    el = document.createElement('button');
    el.type = 'button';
    el.className = 'eznf';
    el.setAttribute('aria-label', 'فعّل الإشعارات');
    el.innerHTML = '<span class="eznf__i" aria-hidden="true">🔔</span><span class="eznf__t">فعّل الإشعارات</span>';
    el.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var p = perm();
      if (p === 'granted') { done = true; hide(); showPanel('on'); return; }
      if (p === 'denied') { showPanel('denied'); return; }
      if (p === 'unsupported') { showPanel('unsupported'); return; }
      var OS = window.OneSignal;
      var asked = false;
      try {
        if (OS && OS.Notifications && OS.Notifications.requestPermission) { OS.Notifications.requestPermission(); asked = true; }
      } catch (err) {}
      if (!asked && window.Notification && Notification.requestPermission) {
        try { Notification.requestPermission(); asked = true; } catch (err) {}
      }
      setTimeout(check, 800);
      setTimeout(check, 2500);
      setTimeout(check, 6000);
    });
    document.body.appendChild(el);
  }

  function check() {
    var OS = window.OneSignal;
    if (perm() === 'granted' || isOn(OS)) { done = true; hide(); closePanel(); return; }
    show();
  }

  function start() {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(function (OS) {
      window.OneSignal = OS;
      setTimeout(check, 700);
      try {
        if (OS.Notifications && OS.Notifications.addEventListener) {
          OS.Notifications.addEventListener('permissionChange', function (p) { if (p === true) setTimeout(check, 900); });
        }
      } catch (e) {}
      setInterval(check, 15000);
    });
  }

  window.EZNF = { check: check, perm: perm, panel: showPanel };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
