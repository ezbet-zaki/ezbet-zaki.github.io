/* مكوّن النتيجة الوحيد في الموقع — كل كارت بيعرض نتيجة لازم يستخدم الدالة دي.
   القاعدة: صاحب الأرض على اليمين، فالحاوية dir="rtl" وأول رقم في الـDOM (data-hs)
   بيقعد على اليمين جنب فريقه، والضيف على الشمال. ممنوع قلب الأرقام كنص. */
(function (root) {
  'use strict';

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* hs = أهداف صاحب الأرض، as = أهداف الضيف */
  function pair(hs, as, opt) {
    opt = opt || {};
    var cls = 'ezls__sc' + (opt.pre ? ' ezls__sc--pre' : '');
    if (opt.pre || hs === '' || hs == null || as === '' || as == null) {
      return '<b class="' + cls + '" dir="rtl">—</b>';
    }
    return '<b class="' + cls + '" dir="rtl">' +
      '<span data-hs>' + esc(hs) + '</span><i>:</i><span data-as>' + esc(as) + '</span></b>';
  }

  var api = { pair: pair, esc: esc, HOME_SIDE: 'right' };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EZScore = api;
})(typeof window !== 'undefined' ? window : globalThis);
