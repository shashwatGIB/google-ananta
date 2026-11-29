/* Client Portal login screen (ADR 0053). Canonical copy: smart-bin-backend/lambda/client-portal-auth/web/.
 * Copy this file into each site repo and load it FIRST in <head>:
 *   <script src="portal-login.js" data-site="google-ananta" data-client="Google Ananta"
 *           data-logo="m/logo-color.png" data-logo-dark="m/logo-white.png" data-api="https://<function-url>"></script>
 * Branded gate only: the site's data files are still public until assets move (step 2).
 */
(function () {
  var me = document.currentScript;
  var cfg = {
    site: me.dataset.site,
    client: me.dataset.client || '',
    logo: me.dataset.logo || '',
    logoDark: me.dataset.logoDark || '', // optional light-on-dark logo for dark mode
    api: (me.dataset.api || '').replace(/\/$/, ''),
  };
  var KEY = 'portal-token:' + cfg.site;
  var root = document.documentElement;
  root.classList.add('pl-locked');

  var css =
    'html.pl-locked body>*:not(#pl-gate){display:none!important}' +
    '#pl-gate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;' +
    'background:var(--pl-bg);color:var(--pl-ink);font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:24px}' +
    '#pl-gate{--pl-bg:#f6f5f1;--pl-card:#fff;--pl-ink:#1d1d1b;--pl-mu:#6b6a64;--pl-ln:#e4e2db;--pl-err:#b3261e}' +
    '@media (prefers-color-scheme:dark){#pl-gate{--pl-bg:#141413;--pl-card:#1e1e1c;--pl-ink:#ecebe6;--pl-mu:#a3a29b;--pl-ln:#33332f;--pl-err:#f2b8b5}}' +
    '#pl-gate form{width:100%;max-width:380px;background:var(--pl-card);border:1px solid var(--pl-ln);border-radius:16px;padding:32px 28px;box-shadow:0 8px 30px rgba(0,0,0,.06)}' +
    '#pl-gate img{height:36px;display:block;margin:0 0 24px}' +
    '#pl-gate h1{font-size:22px;font-weight:600;margin:0 0 4px}' +
    '#pl-gate .pl-sub{color:var(--pl-mu);margin:0 0 24px}' +
    '#pl-gate label{display:block;font-size:13px;font-weight:500;margin:0 0 6px}' +
    '#pl-gate input{width:100%;box-sizing:border-box;font:inherit;color:inherit;background:transparent;border:1px solid var(--pl-ln);border-radius:10px;padding:11px 12px;margin:0 0 16px}' +
    '#pl-gate input:focus{outline:2px solid var(--pl-accent);outline-offset:1px;border-color:transparent}' +
    '#pl-gate button{width:100%;font:inherit;font-weight:600;color:#fff;background:var(--pl-accent);border:0;border-radius:10px;padding:12px;cursor:pointer}' +
    '#pl-gate button:disabled{opacity:.6;cursor:wait}' +
    '#pl-gate .pl-err{color:var(--pl-err);font-size:14px;min-height:20px;margin:12px 0 0}' +
    '#pl-gate .pl-foot{color:var(--pl-mu);font-size:12px;text-align:center;margin:20px 0 0}' +
    '#pl-out{position:fixed;right:16px;bottom:16px;z-index:2147483646;font:13px system-ui,sans-serif;padding:8px 14px;border-radius:999px;' +
    'border:1px solid rgba(127,127,127,.35);background:rgba(127,127,127,.12);color:inherit;cursor:pointer;backdrop-filter:blur(6px)}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function accent() {
    if (me.dataset.accent) return me.dataset.accent; // for pages whose brand colour is too light for white text
    var s = getComputedStyle(root);
    return (s.getPropertyValue('--accent') || s.getPropertyValue('--brand') || '').trim() || '#1f6f5c';
  }

  function api(path, opts) {
    return fetch(cfg.api + path, opts).then(function (r) {
      return r.json().then(function (b) {
        return { ok: r.ok, status: r.status, body: b };
      });
    });
  }

  function unlock() {
    var g = document.getElementById('pl-gate');
    if (g) g.remove();
    root.classList.remove('pl-locked');
    if (!document.getElementById('pl-out')) {
      var b = document.createElement('button');
      b.id = 'pl-out';
      b.type = 'button';
      b.textContent = 'Sign out';
      b.onclick = function () {
        localStorage.removeItem(KEY);
        location.reload();
      };
      document.body.appendChild(b);
    }
  }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text) n.textContent = text;
    return n;
  }

  function showGate(message) {
    if (document.getElementById('pl-gate')) return;
    var gate = el('div', { id: 'pl-gate' });
    gate.style.setProperty('--pl-accent', accent());
    var form = el('form', { novalidate: '' });
    if (cfg.logo) {
      var pic = el('picture', {});
      if (cfg.logoDark) pic.appendChild(el('source', { srcset: cfg.logoDark, media: '(prefers-color-scheme: dark)' }));
      pic.appendChild(el('img', { src: cfg.logo, alt: 'InfinityBox' }));
      form.appendChild(pic);
    }
    form.appendChild(el('h1', {}, cfg.client ? cfg.client : 'Sign in'));
    form.appendChild(el('p', { class: 'pl-sub' }, 'Sign in to view your operations dashboard'));
    form.appendChild(el('label', { for: 'pl-u' }, 'Username'));
    var u = el('input', { id: 'pl-u', name: 'username', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: '' });
    form.appendChild(u);
    form.appendChild(el('label', { for: 'pl-p' }, 'Password'));
    var p = el('input', { id: 'pl-p', name: 'password', type: 'password', autocomplete: 'current-password', required: '' });
    form.appendChild(p);
    var btn = el('button', { type: 'submit' }, 'Sign in');
    form.appendChild(btn);
    var err = el('p', { class: 'pl-err', role: 'alert', 'aria-live': 'polite' }, message || '');
    form.appendChild(err);
    form.appendChild(el('p', { class: 'pl-foot' }, 'Powered by InfinityBox'));
    form.onsubmit = function (e) {
      e.preventDefault();
      if (!u.value.trim() || !p.value) {
        err.textContent = 'Enter your username and password.';
        return;
      }
      btn.disabled = true;
      err.textContent = '';
      api('/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: u.value.trim(), password: p.value, site: cfg.site }),
      })
        .then(function (r) {
          if (r.ok) {
            localStorage.setItem(KEY, r.body.token);
            unlock();
          } else {
            err.textContent = r.status === 401 ? 'Wrong username or password.' : 'Sign-in is unavailable. Please try again.';
            p.value = '';
            p.focus();
          }
        })
        .catch(function () {
          err.textContent = 'Cannot reach the sign-in service. Check your connection and try again.';
        })
        .then(function () {
          btn.disabled = false;
        });
    };
    gate.appendChild(form);
    document.body.appendChild(gate);
    u.focus();
  }

  function whenBody(fn) {
    if (document.body) fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  var token = localStorage.getItem(KEY);
  if (!token) return whenBody(function () { showGate(); });
  api('/me', { headers: { authorization: 'Bearer ' + token } })
    .then(function (r) {
      if (r.ok) return whenBody(unlock);
      localStorage.removeItem(KEY);
      whenBody(function () { showGate(); });
    })
    .catch(function () {
      whenBody(function () { showGate('Cannot reach the sign-in service. Check your connection and try again.'); });
    });
})();
