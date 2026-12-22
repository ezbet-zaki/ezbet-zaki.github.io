/* القراءة الصوتية للخبر وتوقعات الطقس — Web Speech API (ar-EG) */
(function () {
  'use strict';
  var synth = window.speechSynthesis || null;
  var btns = document.querySelectorAll('[data-listen],[data-audio]');
  if (!btns.length) return;

  var EXCL = '.srcs,.rel,.adwrap,.leadcap,.story__meta,.q,.share,.listen,.listen__msg,.upd__img,.upd__cap,.sr';
  var NOVOICE = 'جهازك مش فيه صوت عربي مثبت، فمش هينفع يقرا. على أندرويد: الإعدادات ← اللغة والإدخال ← تحويل النص لكلام ← نزّل العربي. على آيفون: الإعدادات ← إمكانية الوصول ← المحتوى المنطوق ← الأصوات ← عربي. وبعدها جرّب الزرار تاني.';
  var cur = null, voice = null;

  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  function collect(sel) {
    var out = [], nodes = document.querySelectorAll(sel), i, j;
    for (i = 0; i < nodes.length; i++) {
      var c = nodes[i].cloneNode(true);
      var bad = c.querySelectorAll(EXCL);
      for (j = 0; j < bad.length; j++) { if (bad[j].parentNode) bad[j].parentNode.removeChild(bad[j]); }
      var t = norm(c.innerText || c.textContent);
      if (t) out.push(t);
    }
    return out.join('. ');
  }

  function chunk(text, max) {
    var words = text.split(' '), out = [], c = '', i;
    for (i = 0; i < words.length; i++) {
      if (c && (c.length + words[i].length + 1) > max) { out.push(c); c = words[i]; }
      else { c = c ? c + ' ' + words[i] : words[i]; }
    }
    if (c) out.push(c);
    return out;
  }

  function arVoice() {
    var vs = (synth && synth.getVoices()) || [], ar = [], i;
    for (i = 0; i < vs.length; i++) { if (/^ar(\b|[-_])/i.test(vs[i].lang || '')) ar.push(vs[i]); }
    if (!ar.length) return null;
    for (i = 0; i < ar.length; i++) {
      if (/[-_]eg\b/i.test(ar[i].lang || '') || /egypt|مصر/i.test(ar[i].name || '')) return ar[i];
    }
    return ar[0];
  }

  function msgEl(btn, text) {
    var box = btn.parentNode, m = box.querySelector('.listen__msg');
    if (!m) { m = document.createElement('div'); m.className = 'listen__msg'; box.insertBefore(m, btn.nextSibling); }
    m.textContent = text; m.hidden = false;
  }
  function clearMsg(btn) {
    var m = btn.parentNode.querySelector('.listen__msg');
    if (m) { m.hidden = true; m.textContent = ''; }
  }

  function setState(btn, on) {
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    var lab = btn.querySelector('.listen__txt');
    if (lab) lab.textContent = on ? 'إيقاف القراءة' : (btn.getAttribute('data-label') || 'اسمع الخبر');
  }

  function stop(state) {
    if (!state) return;
    state.stop = true;
    try { synth.cancel(); } catch (e) {}
    if (cur === state) cur = null;
    setState(state.btn, false);
  }

  function speakAll(btn, text) {
    var parts = chunk(text, 160), state = { btn: btn, parts: parts, i: 0, stop: false, started: false };
    cur = state;
    setState(btn, true);

    var watchdog = setTimeout(function () {
      if (!state.started && !state.stop) {
        stop(state);
        msgEl(btn, NOVOICE);
      }
    }, 3000);

    function next() {
      if (state.stop || state.i >= parts.length) { clearTimeout(watchdog); stop(state); return; }
      var u = new SpeechSynthesisUtterance(parts[state.i++]);
      u.lang = (voice && voice.lang) || 'ar-EG';
      if (voice) { u.voice = voice; }
      u.rate = 0.95; u.pitch = 1; u.volume = 1;
      u.onstart = function () { state.started = true; clearTimeout(watchdog); };
      u.onend = function () { next(); };
      u.onerror = function (ev) {
        var err = (ev && ev.error) || '';
        clearTimeout(watchdog);
        stop(state);
        if (/not-allowed|audio-busy/i.test(err)) { msgEl(btn, 'المتصفح منع تشغيل الصوت. دوس على الزرار تاني، ولو الصوت مقفول على الجهاز افتحه.'); }
        else { msgEl(btn, NOVOICE); }
      };
      try { synth.speak(u); } catch (e) { clearTimeout(watchdog); stop(state); msgEl(btn, NOVOICE); }
    }
    next();
  }

  var players = {};
  function toggleAudio(btn, src) {
    var a = players[src];
    if (a && !a.paused) { a.pause(); try { a.currentTime = 0; } catch (e) {} setState(btn, false); return; }
    clearMsg(btn);
    if (!a) {
      a = new Audio(src);
      a.preload = 'none';
      a.addEventListener('ended', function () { setState(btn, false); });
      a.addEventListener('error', function () { setState(btn, false); msgEl(btn, 'الملف الصوتي مش متاح دلوقتي، جرّب تاني بعد شوية.'); });
      players[src] = a;
    }
    setState(btn, true);
    var p = a.play();
    if (p && p.catch) { p.catch(function () { setState(btn, false); msgEl(btn, 'المتصفح منع تشغيل الصوت. دوس على الزرار تاني.'); }); }
  }

  function startWith(btn, text) {
    voice = arVoice();
    if (voice) { speakAll(btn, text); return; }
    var list = [];
    try { list = synth.getVoices() || []; } catch (e) {}
    if (list.length) { msgEl(btn, NOVOICE); return; }   // مفيش صوت عربي على الجهاز
    // الأصوات لسه بتحمّل (سفاري بيعمل كده) — نستنى شوية قبل ما نقول مفيش صوت
    var done = false;
    var go = function () {
      if (done) { return; }
      done = true;
      voice = arVoice();
      if (!voice) { msgEl(btn, NOVOICE); return; }
      speakAll(btn, text);
    };
    try { synth.onvoiceschanged = go; } catch (e) {}
    setTimeout(go, 1400);
  }

  for (var b = 0; b < btns.length; b++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        var aud = btn.getAttribute('data-audio');
        if (aud) { toggleAudio(btn, aud); return; }
        if (!synth) { msgEl(btn, 'المتصفح ده مش بيدعم القراءة الصوتية. جرّب كروم أو سفاري.'); return; }
        if (cur) { var same = (cur.btn === btn); stop(cur); if (same) { return; } }
        clearMsg(btn);
        var sel = btn.getAttribute('data-listen') || '.story';
        var text = collect(sel);
        if (!text) { msgEl(btn, 'مفيش نص أقراه في الصفحة دي.'); return; }
        startWith(btn, text);
      });
    })(btns[b]);
  }

  if (synth) {
    try { synth.getVoices(); } catch (e) {}
    if ('onvoiceschanged' in synth) {
      synth.onvoiceschanged = function () { voice = arVoice(); };
    }
    window.addEventListener('pagehide', function () { if (cur) { stop(cur); } });
  }
})();
