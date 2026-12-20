/* زرار صغير «فعّل الإشعارات» — بيظهر بس للزائر اللي إشعاراته مش مفعّلة.
   ضغطة واحدة بتفتح طلب الإذن من المتصفح، ولو اتفعّلت خلاص (الزرار يختفي).
   لو فشلت تاني مرة، الزائر بيتحوّل لصفحة «متابعاتي» اللي فيها الشرح والخطوات كاملة.
   زرار صغير مش بياخد مساحة ولا بيزحم الصفحة. */
(function () {
  'use strict';
  if (/follow\.html$/.test(location.pathname)) return;
  var el = null, pending = false;
  var FAIL_KEY = 'eznf:fails';

  function perm() {
    try { return (window.Notification && Notification.permission) || 'unsupported'; } catch (e) { return 'unsupported'; }
  }

  function fails() {
    try { return parseInt(localStorage.getItem(FAIL_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }
  function addFail() {
    try { var n = fails() + 1; localStorage.setItem(FAIL_KEY, String(n)); return n; } catch (e) { return 1; }
  }
  function clearFails() { try { localStorage.removeItem(FAIL_KEY); } catch (e) {} }

  /* الزرار بيختفي بس لو الإذن مفعّل والاشتراك متصل فعلًا في OneSignal.
     لو الإذن مسموح والاشتراك مش متصل، الزرار يفضل ظاهر عشان الضغطة تصلّح الاشتراك */
  function isOn(OS) {
    try {
      var granted = (perm() === 'granted') || !!(OS && OS.Notifications && OS.Notifications.permission === true);
      if (!granted) return false;
      var p = OS && OS.User && OS.User.PushSubscription;
      if (p && p.optedIn === false && !p.id) return false;
      return true;
    } catch (e) {}
    return false;
  }

  function hide() { if (el && el.parentNode) el.parentNode.removeChild(el); el = null; }

  function show() {
    if (el) return;
    el = document.createElement('button');
    el.type = 'button';
    el.className = 'eznf eznf--mini';
    el.setAttribute('aria-label', 'فعّل الإشعارات');
    el.innerHTML = '<span class="eznf__i" aria-hidden="true">🔔</span><span class="eznf__t">فعّل الإشعارات</span>';
    el.addEventListener('click', onClick);
    document.body.appendChild(el);
  }

  function subscribeNow() {
    var OS = window.OneSignal;
    try {
      if (OS && OS.User && OS.User.PushSubscription && OS.User.PushSubscription.optIn) {
        OS.User.PushSubscription.optIn();
      }
    } catch (e) {}
  }

  function onClick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (perm() === 'granted' || isOn(window.OneSignal)) { hide(); clearFails(); return; }
    if (pending) return;
    pending = true;
    var OS = window.OneSignal, asked = false;
    try {
      if (OS && OS.Notifications && OS.Notifications.requestPermission) {
        OS.Notifications.requestPermission();
        asked = true;
      }
    } catch (err) {}
    if (!asked && window.Notification && Notification.requestPermission) {
      try { Notification.requestPermission(); } catch (err) {}
    }
    setTimeout(function () { judge(false); }, 1500);
    setTimeout(function () { judge(true); }, 4000);
  }

  /* نتيجة الضغطة: نجحت ← الزرار يختفي من غير أي حاجة تانية.
     فشلت أول مرة ← يفضل مكانه. فشلت تاني مرة ← يروح لصفحة «متابعاتي» */
  function judge(final) {
    if (!pending) return;
    if (perm() === 'granted' || isOn(window.OneSignal)) {
      pending = false; hide(); clearFails(); subscribeNow(); return;
    }
    if (perm() === 'denied') final = true;
    if (!final) return;
    pending = false;
    var n = addFail();
    if (n >= 2) location.href = 'follow.html';
  }

  function check() {
    if (perm() === 'granted' || isOn(window.OneSignal)) { hide(); clearFails(); return; }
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

  window.EZNF = { check: check, perm: perm, fails: fails };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
