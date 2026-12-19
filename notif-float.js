/* زرار عائم لتفعيل الإشعارات — بيظهر بس للزائر اللي مش مفعّل، وبيختفي أول ما يفعّل */
(function () {
  'use strict';
  if (/follow\.html$/.test(location.pathname)) return;
  var el = null, done = false;

  function hide() { if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }

  function isOn(OS) {
    try {
      /* إذن المتصفح ممنوح = المستخدم فعّل الإشعارات على الجهاز ده */
      if (window.Notification && Notification.permission === 'granted') return true;
      var s = OS && OS.User && OS.User.PushSubscription;
      if (s && s.optedIn === true) return true;
      if (s && s.id) return true;
      if (OS && OS.Notifications && OS.Notifications.permission === true) return true;
      return false;
    } catch (e) { return false; }
  }

  function show() {
    if (el || done) return;
    el = document.createElement('button');
    el.type = 'button';
    el.className = 'eznf';
    el.setAttribute('aria-label', 'فعّل الإشعارات');
    el.innerHTML = '<span class="eznf__i" aria-hidden="true">🔔</span><span class="eznf__t">فعّل الإشعارات</span>';
    el.addEventListener('click', function () {
      var OS = window.OneSignal;
      var asked = false;
      try {
        if (OS && OS.Notifications && OS.Notifications.requestPermission) {
          OS.Notifications.requestPermission(); asked = true;
        } else if (OS && OS.Slidedown && OS.Slidedown.promptPush) {
          OS.Slidedown.promptPush(); asked = true;
        }
      } catch (e) {}
      if (!asked && window.Notification && Notification.requestPermission) {
        try { Notification.requestPermission(); } catch (e) {}
      }
      if (window.Notification && Notification.permission === 'denied' && el) {
        el.setAttribute('title', 'الإشعارات مقفولة من إعدادات المتصفح — افتح إعدادات الموقع واسمح بالإشعارات');
      }
      setTimeout(check, 1500);
      setTimeout(check, 4000);
      setTimeout(check, 9000);
    });
    document.body.appendChild(el);
  }

  function check() {
    var OS = window.OneSignal;
    if (!OS) return;
    if (isOn(OS)) { done = true; hide(); return; }
    show();
  }

  function start() {
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(function (OS) {
      window.OneSignal = OS;
      setTimeout(check, 900);
      try {
        if (OS.Notifications && OS.Notifications.addEventListener) {
          OS.Notifications.addEventListener('permissionChange', function (p) { if (p === true) setTimeout(check, 1200); });
        }
      } catch (e) {}
      try {
        var s = OS.User && OS.User.PushSubscription;
        if (s && s.addEventListener) s.addEventListener('change', function () { setTimeout(check, 900); });
      } catch (e) {}
      setInterval(check, 15000);
    });
  }

  window.EZNF = { check: check };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
