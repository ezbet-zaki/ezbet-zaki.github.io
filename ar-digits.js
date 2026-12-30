/* كل رقم بيظهر للزائر عربي — بنحوّل أي رقم لاتيني في نص الصفحة لأرقام هندية (٠١٢٣٤٥٦٧٨٩).
   بيلقط المحتوى اللي جاي من الجافاسكريبت كمان (النتايج، الدقايق، العدادات) من غير ما نلمس
   سكريبت أو ستايل أو حقول إدخال. لو حاجة لازم تفضل أرقام لاتيني، حطّ عليها data-latin-digits. */
(function () {
  'use strict';
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1, SVG: 1 };

  function conv(s) {
    if (!/[0-9]/.test(s)) return s;
    return s.replace(/[0-9]/g, function (d) { return AR.charAt(+d); });
  }

  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      var p = node.parentNode;
      if (p && SKIP[p.nodeName]) return;
      var t = node.nodeValue, c = conv(t);
      if (c !== t) node.nodeValue = c;
      return;
    }
    if (node.nodeType !== 1) return;
    if (SKIP[node.nodeName]) return;
    if (node.hasAttribute && node.hasAttribute('data-latin-digits')) return;
    var ch = node.childNodes;
    for (var i = 0; i < ch.length; i++) walk(ch[i]);
  }

  function run() { if (document.body) walk(document.body); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();

  try {
    var queued = false, batch = [];
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) batch.push(ms[i]);
      if (queued) return;
      queued = true;
      setTimeout(function () {
        queued = false;
        var list = batch;
        batch = [];
        for (var j = 0; j < list.length; j++) {
          var m = list[j];
          if (m.type === 'characterData') walk(m.target);
          else for (var k = 0; k < m.addedNodes.length; k++) walk(m.addedNodes[k]);
        }
      }, 0);
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  } catch (e) {}
})();
