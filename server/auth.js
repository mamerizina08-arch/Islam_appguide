// Password protection for the personal deployment of Zina (Cloudflare Pages Functions).
//
// - The password lives only in Cloudflare, as an encrypted secret ZINA_PASSWORD
//   chosen by the owner. It is never in the code, the repository or the app.
// - Fail closed: without a password of at least MIN_PASSWORD_LENGTH characters,
//   nothing of Zina is served.
// - After a correct password, a signed cookie (HMAC-SHA-256, key derived from the
//   password) keeps the device signed in. Changing the password signs every device out.
// - Wrong passwords are slowed down; the cookie is HttpOnly, Secure, SameSite=Strict.
import { SECURITY_HEADERS } from './security.js';

export const COOKIE = '__Host-zina-session';
export const MIN_PASSWORD_LENGTH = 12;
export const SESSION_DAYS = 180;
const RENEW_BELOW_DAYS = 150;
const DAY = 24 * 60 * 60;
const FAILURE_DELAY_MS = 1000;
export const PREFIX = '/__zina/';

const encoder = new TextEncoder();

function base64url(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64url(text) {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function sessionKey(password) {
  const material = await crypto.subtle.digest('SHA-256', encoder.encode(`zina-session-v1\u0000${password}`));
  return crypto.subtle.importKey('raw', material, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

/** Constant-time comparison of two strings, through their SHA-256 digests. */
export async function samePassword(given, expected) {
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(given)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected))
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function createToken(password, now = Date.now()) {
  const expires = Math.floor(now / 1000) + SESSION_DAYS * DAY;
  const signature = await crypto.subtle.sign('HMAC', await sessionKey(password), encoder.encode(`v1.${expires}`));
  return `${expires}.${base64url(signature)}`;
}

/** Returns the expiry (seconds) of a valid token, or null. */
export async function verifyToken(token, password, now = Date.now()) {
  if (typeof token !== 'string') return null;
  const match = /^(\d{10,12})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return null;
  const expires = Number(match[1]);
  const nowSeconds = Math.floor(now / 1000);
  if (expires <= nowSeconds || expires > nowSeconds + (SESSION_DAYS + 1) * DAY) return null;
  let signature;
  try {
    signature = fromBase64url(match[2]);
  } catch {
    return null;
  }
  // Only the canonical encoding is accepted (no equivalent variants of a signature).
  if (base64url(signature) !== match[2]) return null;
  const ok = await crypto.subtle.verify('HMAC', await sessionKey(password), signature, encoder.encode(`v1.${expires}`));
  return ok ? expires : null;
}

function readCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}

function sessionCookie(token) {
  return `${COOKIE}=${token}; Path=/; Max-Age=${SESSION_DAYS * DAY}; HttpOnly; Secure; SameSite=Strict`;
}

const CLEAR_COOKIE = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

/** Adds the security headers to any response (Cloudflare does not apply _headers to Functions). */
export function secure(response, extra = {}) {
  const out = new Response(response.body, response);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) out.headers.set(k, v);
  for (const [k, v] of Object.entries(extra)) out.headers.set(k, v);
  return out;
}

function safeNext(value) {
  return typeof value === 'string' && /^\/(?!\/)[A-Za-z0-9/_\-.%?=&]*$/.test(value) && !value.startsWith(PREFIX) ? value : '/';
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function page(title, body, status) {
  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#faf6f0">
<title>${escapeHtml(title)}</title>
<style>
:root{color-scheme:light dark;--bg:#faf6f0;--card:#fffdf9;--line:#eae0d2;--text:#3b2f2a;--muted:#6f6056;--rose:#9a5b5d;--err:#8a3b3d}
@media (prefers-color-scheme:dark){:root{--bg:#1f1915;--card:#2a221d;--line:#3d332c;--text:#f3ebe3;--muted:#c4b6aa;--rose:#e3a9a6;--err:#f0a3a3}}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px 16px;background:var(--bg);color:var(--text);font:16px/1.5 -apple-system,system-ui,'Segoe UI',sans-serif}
main{width:100%;max-width:380px;display:flex;flex-direction:column;gap:20px;text-align:center}
.z{font:italic 500 64px/1 Georgia,'Times New Roman',serif;color:var(--rose)}
h1{margin:0;font:500 30px/1.2 Georgia,'Times New Roman',serif}
p{margin:0;color:var(--muted);font-size:15px}
form{display:flex;flex-direction:column;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:20px}
label{text-align:left;font-size:14px;color:var(--muted)}
input{width:100%;height:48px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--text);font-size:16px}
button{height:48px;border:0;border-radius:999px;background:var(--rose);color:#fff;font-size:16px;font-weight:600}
.err{color:var(--err);font-size:14px}
</style>
</head>
<body><main><div class="z" aria-hidden="true">Z</div>${body}</main></body>
</html>`;
  return new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

function loginPage(next, error) {
  return page(
    'Zina',
    `<h1>Zina</h1>
<p>Espace privé.</p>
<form method="post" action="${PREFIX}login">
<input type="hidden" name="next" value="${escapeHtml(next)}">
<label for="password">Mot de passe</label>
<input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
${error ? '<p class="err" role="alert">Mot de passe incorrect.</p>' : ''}
<button type="submit">Entrer</button>
</form>`,
    401
  );
}

function wantsPage(request) {
  return request.method === 'GET' && (request.headers.get('Sec-Fetch-Mode') === 'navigate' || (request.headers.get('Accept') || '').includes('text/html'));
}

/**
 * Accepts only form posts coming from Zina itself. Browsers send Sec-Fetch-Site
 * (Safari 16.4+, Chrome, Firefox); with "Referrer-Policy: no-referrer" the Origin
 * header of a form post is the string "null", so it is only checked when it is real.
 */
function sameSitePost(request, url) {
  const site = request.headers.get('Sec-Fetch-Site');
  if (site) return site === 'same-origin';
  const origin = request.headers.get('Origin');
  if (origin && origin !== 'null') return origin === url.origin;
  return true;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The whole protection. `next` serves the real files once the visitor is signed in. */
export async function handle(request, env, next, now = Date.now()) {
  const url = new URL(request.url);
  const password = env && typeof env.ZINA_PASSWORD === 'string' ? env.ZINA_PASSWORD : '';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return secure(page('Zina', '<h1>Zina</h1><p>Cet espace n’est pas encore configuré.</p>', 503));
  }

  if (url.pathname === `${PREFIX}login`) {
    if (request.method === 'POST') {
      if (!sameSitePost(request, url)) return secure(new Response('Forbidden', { status: 403 }));
      let given = '';
      let target = '/';
      try {
        const form = await request.formData();
        given = String(form.get('password') || '');
        target = safeNext(String(form.get('next') || '/'));
      } catch {
        given = '';
      }
      if (given.length > 0 && given.length <= 1024 && (await samePassword(given, password))) {
        return secure(new Response(null, { status: 303, headers: { Location: target, 'Cache-Control': 'no-store' } }), {
          'Set-Cookie': sessionCookie(await createToken(password, now))
        });
      }
      await sleep(FAILURE_DELAY_MS);
      return secure(loginPage(target, true));
    }
    return secure(loginPage(safeNext(url.searchParams.get('next')), false));
  }

  if (url.pathname === `${PREFIX}logout` && request.method === 'POST') {
    if (!sameSitePost(request, url)) return secure(new Response('Forbidden', { status: 403 }));
    return secure(new Response(null, { status: 303, headers: { Location: `${PREFIX}login`, 'Cache-Control': 'no-store' } }), {
      'Set-Cookie': CLEAR_COOKIE
    });
  }

  const expires = await verifyToken(readCookie(request, COOKIE), password, now);

  if (url.pathname === `${PREFIX}status`) {
    return secure(
      new Response(JSON.stringify({ signedIn: expires !== null }), {
        status: expires !== null ? 200 : 401,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      })
    );
  }

  if (expires === null) {
    if (wantsPage(request)) return secure(loginPage(safeNext(url.pathname + url.search), false));
    return secure(new Response('Unauthorized', { status: 401, headers: { 'Cache-Control': 'no-store' } }));
  }

  if (url.pathname.startsWith(PREFIX)) return secure(new Response('Not found', { status: 404 }));

  const response = secure(await next());
  // Sliding session: renew quietly while the device keeps using Zina.
  if (expires - Math.floor(now / 1000) < RENEW_BELOW_DAYS * DAY) {
    response.headers.append('Set-Cookie', sessionCookie(await createToken(password, now)));
  }
  if (url.pathname === '/sw.js' || url.pathname === '/index.html' || url.pathname === '/') {
    response.headers.set('Cache-Control', 'no-cache');
  }
  return response;
}
