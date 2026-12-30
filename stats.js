(function () {
  'use strict';
  try {
    var KEY = 'ez_vid';
    var vid = '';
    try { vid = localStorage.getItem(KEY) || ''; } catch (e) {}
    if (!vid) {
      vid = 'v' + Math.random().toString(36).slice(2, 7) + Date.now().toString(36).slice(-4);
      try { localStorage.setItem(KEY, vid); } catch (e) {}
    }
    var name = '';
    try { name = localStorage.getItem('ez_vname') || ''; } catch (e) {}
    var sec = document.body ? (document.body.getAttribute('data-sec') || '') : '';
    var body = {
      vid: vid,
      p: location.pathname,
      r: document.referrer || '',
      n: name,
      w: (window.screen && screen.width) || 0,
      tz: ''
    };
    try { body.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    fetch('https://ezbet-push.yf41439.workers.dev/stats/hit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
      cache: 'no-store'
    }).catch(function () {});
  } catch (e) {}
})();
