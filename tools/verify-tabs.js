/* فحص تابات الماتشات: تاريخ كل كارت + تكرار + تغطية caf.json
   الاستخدام: tools cloud_browser execute-js --script-file /downloads/ghrepo/tools/verify-tabs.js */
(function () {
  function norm(x) {
    return String(x || '').replace(/[\u0640\u064b-\u0652]/g, '').replace(/[أإآا]/g, 'ا')
      .replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  }
  function cards(sel) {
    var n = document.querySelector(sel);
    if (!n) return [];
    return [].slice.call(n.querySelectorAll('.mt')).map(function (c) {
      var nm = [].slice.call(c.querySelectorAll('.tname')).map(function (x) { return x.textContent.trim(); });
      return { h: nm[0] || '', a: nm[1] || '', k: c.getAttribute('data-kickoff') || '' };
    });
  }
  /* مطابقة مرنة: نفس الاسم أو بداية مشتركة 4 حروف (نقل حروف مختلف بين المصدرين) */
  function like(x, y) {
    if (x === y) return true;
    if (x.length < 5 || y.length < 5) return false;
    var a = {}, b = {}, i, ka = 0, kb = 0, inter = 0;
    for (i = 0; i < x.length; i++) if (!a[x[i]]) { a[x[i]] = 1; ka++; }
    for (i = 0; i < y.length; i++) if (!b[y[i]]) { b[y[i]] = 1; kb++; }
    Object.keys(a).forEach(function (c) { if (b[c]) inter++; });
    return (2 * inter) / (ka + kb) >= 0.8;
  }
  function has(list, h, a) {
    var H = norm(h).replace(/\s+/g, ''), A = norm(a).replace(/\s+/g, '');
    return list.some(function (c) {
      var x = norm(c.h).replace(/\s+/g, ''), y = norm(c.a).replace(/\s+/g, '');
      return (like(x, H) && like(y, A)) || (like(x, A) && like(y, H));
    });
  }
  function dupes(list) {
    var seen = {}, d = [];
    list.forEach(function (c) {
      var k = norm(c.h) + '|' + norm(c.a), k2 = norm(c.a) + '|' + norm(c.h);
      if (seen[k] || seen[k2]) d.push(c.h + ' × ' + c.a);
      seen[k] = 1;
    });
    return d;
  }
  return (async function () {
    var out = { errors: [] };
    var today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
    function dates(list) { var d = {}; list.forEach(function (c) { var k = c.k.slice(0, 10) || 'بدون'; d[k] = (d[k] || 0) + 1; }); return d; }

    var t = cards('#sb-board');
    out.today = { n: t.length, dates: dates(t), dup: dupes(t) };
    t.forEach(function (c) { if (c.k.slice(0, 10) !== today) out.errors.push('النهاردة فيه كارت بتاريخ ' + c.k); });

    var ub = document.querySelector('.sb-tab[data-v="upcoming"]'); if (ub) ub.click();
    await new Promise(function (r) { setTimeout(r, 12000); });
    var u = cards('#sb-upcoming');
    out.upcoming = { n: u.length, dates: dates(u), dup: dupes(u) };
    u.forEach(function (c) { if (c.k.slice(0, 10) && c.k.slice(0, 10) <= today) out.errors.push('القادمة فيه كارت بتاريخ ' + c.k); });

    var db = document.querySelector('.sb-tab[data-v="done"]'); if (db) db.click();
    await new Promise(function (r) { setTimeout(r, 12000); });
    var f = cards('#sb-finished');
    out.done = { n: f.length, dates: dates(f), dup: dupes(f) };
    f.forEach(function (c) { if (c.k.slice(0, 10) && c.k.slice(0, 10) >= today) out.errors.push('انتهت فيه كارت بتاريخ ' + c.k); });

    try {
      var caf = await fetch('caf.json?t=' + Date.now()).then(function (r) { return r.json(); });
      var miss = { today: [], up: [], done: [] };
      (caf.matches || []).forEach(function (m) {
        var d = String(m.date || '').slice(0, 10);
        if (d === today) { if (!has(t, m.home, m.away)) miss.today.push(m.home + ' × ' + m.away); }
        else if (d > today) { if (!has(u, m.home, m.away)) miss.up.push(d + ' ' + m.home + ' × ' + m.away); }
        else if (m.status === 'post') { if (!has(f, m.home, m.away)) miss.done.push(d + ' ' + m.home + ' × ' + m.away); }
      });
      out.missingFromCaf = miss;
      Object.keys(miss).forEach(function (k) { miss[k].forEach(function (x) { out.errors.push('ناقص من caf.json في ' + k + ': ' + x); }); });
    } catch (e) { out.errors.push('تعذر قراءة caf.json'); }

    var names = [].slice.call(document.querySelectorAll('#sb-board .tname, #sb-upcoming .tname, #sb-finished .tname'))
      .map(function (x) { return x.textContent.trim(); }).filter(function (n) { return /[A-Za-z]/.test(n); });
    if (names.length) out.errors.push('أسماء لاتينية ظاهرة: ' + names.slice(0, 5).join(' / '));

    out.ok = out.errors.length === 0;
    return out;
  })();
})()
