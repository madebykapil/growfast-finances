/* gf-login.js — sign in with a typed name + PIN, shared by every Growfast app.
   No list of names is shown or downloaded. A first sign-in also needs the 6-digit setup code
   an admin gives out (Growfast Admin › Setup code), then the person chooses their own PIN.

   gfLogin.mount(box, {onEnter}) put the name (and, when needed, setup code) fields into `box`;
                                 onEnter runs when Enter is pressed in them (default: focus #pin)
   gfLogin.signIn({url, key, fn, pin, extra})
        → {session, first} on success, {needCode:true, error} when a setup code is needed,
          {error} otherwise. fn is 'pin-auth' (Growfast team) or 'report-pin-auth' (workspaces).
   gfLogin.name()                the name typed in (trimmed); gfLogin.forget() clears it ("Not you?")
   Copy this file next to each app's index.html (like gf-select.js). */
window.gfLogin = (function () {
  const KEY = 'gf-login-name';
  let typed = '', code = '', showCode = false, boxEl = null, onEnter = null;
  try { typed = localStorage.getItem(KEY) || ''; } catch (e) {}

  function css() {
    if (document.getElementById('gfl-css')) return;
    const s = document.createElement('style'); s.id = 'gfl-css';
    s.textContent = `.gfl{grid-column:1/-1;display:grid;gap:12px;width:100%;margin:2px 0 6px;text-align:left}
.gfl label{display:block;font-size:13px;font-weight:600;opacity:.78;margin:0 0 6px}
.gfl input{width:100%;box-sizing:border-box;min-height:48px;font:inherit;font-size:16px;padding:10px 14px;border-radius:14px;border:2px solid color-mix(in srgb,currentColor 22%,transparent);background:transparent;color:inherit}
.gfl input:focus{outline:none;border-color:color-mix(in srgb,currentColor 70%,transparent)}
.gfl .gfl-code[hidden]{display:none}
.gfl .gfl-first{justify-self:start;background:none;border:0;padding:2px 0;color:inherit;opacity:.75;text-decoration:underline;text-underline-offset:3px;cursor:pointer;font:inherit;font-size:14px;min-height:32px}
.gfl .gfl-hint{font-size:13px;opacity:.72;margin:6px 0 0;line-height:1.4}`;
    document.head.appendChild(s);
  }

  function render() {
    if (!boxEl) return;
    boxEl.innerHTML = `<div class="gfl">
  <div><label for="gfl-name">Your name</label><input id="gfl-name" name="username" autocomplete="username" autocapitalize="words" spellcheck="false" maxlength="60" placeholder="Type your name"></div>
  <div class="gfl-code"${showCode ? '' : ' hidden'}><label for="gfl-code">Setup code <span style="font-weight:500">(first sign-in only)</span></label><input id="gfl-code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="6 digits from your admin">
    <p class="gfl-hint">Then choose a 4 to 6 digit PIN below. You'll use your name and that PIN from now on.</p></div>
  ${showCode ? '' : '<button type="button" class="gfl-first">First time signing in?</button>'}
</div>`;
    const n = boxEl.querySelector('#gfl-name'), c = boxEl.querySelector('#gfl-code');
    n.value = typed; c.value = code;
    n.addEventListener('input', () => { typed = n.value; });
    const toPin = (e) => { if (e.key !== 'Enter') return; e.preventDefault(); if (onEnter) return onEnter(); const p = document.getElementById('pin') || document.querySelector('input[type=password]'); p && p.focus(); };
    n.addEventListener('keydown', toPin); c.addEventListener('keydown', toPin);
    c.addEventListener('input', () => { code = c.value.replace(/\D/g, '').slice(0, 6); });
    const f = boxEl.querySelector('.gfl-first');
    if (f) f.addEventListener('click', () => { showCode = true; render(); boxEl.querySelector('#gfl-code').focus(); });
  }

  function mount(box, opts) {
    css(); boxEl = box || boxEl; if (opts && opts.onEnter) onEnter = opts.onEnter; render();
    const n = boxEl && boxEl.querySelector('#gfl-name');
    if (n && !n.value) setTimeout(() => { try { n.focus({ preventScroll: true }); } catch (e) {} }, 50);
  }

  async function signIn({ url, key, fn = 'pin-auth', pin, extra = {} }) {
    const name = typed.trim();
    if (!name) { const n = document.getElementById('gfl-name'); n && n.focus(); return { error: 'Type your name first' }; }
    if (!/^\d{4,6}$/.test(pin || '')) return { error: 'Your PIN is 4 to 6 digits' };
    const body = { action: 'login_name', name, pin, ...extra };
    if (showCode && code) body.code = code;
    let r, j = {};
    try {
      r = await fetch(url + '/functions/v1/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key }, body: JSON.stringify(body) });
      j = await r.json().catch(() => ({}));
    } catch (e) { return { error: 'Network error. Try again.' }; }
    if (j.need_code) { showCode = true; render(); const c = document.getElementById('gfl-code'); c && c.focus(); return { needCode: true, error: j.error }; }
    if (!r.ok || !j.session) return { error: j.error || 'Sign in failed. Try again.' };
    try { localStorage.setItem(KEY, name); } catch (e) {}
    code = ''; showCode = false;
    return { session: j.session, first: !!j.first };
  }

  function forget() { typed = ''; code = ''; showCode = false; try { localStorage.removeItem(KEY); } catch (e) {} render(); }
  return { mount, signIn, forget, name: () => typed.trim(), needsCode: () => showCode };
})();
