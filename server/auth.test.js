import { describe, expect, it, vi } from 'vitest';
import { COOKIE, SESSION_DAYS, createToken, handle, verifyToken } from './auth.js';

const PASSWORD = 'correct horse battery staple';
const ENV = { ZINA_PASSWORD: PASSWORD };
const ORIGIN = 'https://zina-test.pages.dev';
const DAY = 86400;

const files = () => vi.fn(async () => new Response('<!doctype html>app', { status: 200, headers: { 'Content-Type': 'text/html' } }));
const nav = (path, headers = {}) => new Request(ORIGIN + path, { headers: { Accept: 'text/html', 'Sec-Fetch-Mode': 'navigate', ...headers } });
const login = (password, extra = {}, origin = ORIGIN) =>
  new Request(`${ORIGIN}/__zina/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin },
    body: new URLSearchParams({ password, ...extra }).toString()
  });
const cookieOf = (response) => /__Host-zina-session=([^;]*)/.exec(response.headers.get('Set-Cookie') || '')?.[1];

describe('Personal deployment password protection', () => {
  it('fails closed: without a password (or a short one) nothing is served', async () => {
    for (const env of [{}, { ZINA_PASSWORD: '' }, { ZINA_PASSWORD: 'short' }, undefined]) {
      const next = files();
      const response = await handle(nav('/'), env, next);
      expect(response.status).toBe(503);
      expect(next).not.toHaveBeenCalled();
      const text = await response.text();
      expect(text).toContain('pas encore configuré');
      expect(text).not.toContain('name="password"');
    }
  });

  it('asks for the password before serving anything', async () => {
    const next = files();
    const page = await handle(nav('/coran'), ENV, next);
    expect(page.status).toBe(401);
    expect(await page.text()).toContain('name="password"');
    const asset = await handle(new Request(`${ORIGIN}/content/hadith/fr.json`), ENV, next);
    expect(asset.status).toBe(401);
    expect(next).not.toHaveBeenCalled();
    expect(page.headers.get('Cache-Control')).toBe('no-store');
  });

  it('rejects a wrong password, slowly, without a cookie', async () => {
    const start = Date.now();
    const response = await handle(login('wrong password!!'), ENV, files());
    expect(response.status).toBe(401);
    expect(Date.now() - start).toBeGreaterThanOrEqual(900);
    expect(response.headers.get('Set-Cookie')).toBeNull();
    expect(await response.text()).toContain('Mot de passe incorrect');
  });

  it('signs in with the right password and then serves Zina with security headers', async () => {
    const response = await handle(login(PASSWORD, { next: '/apprendre' }), ENV, files());
    expect(response.status).toBe(303);
    expect(response.headers.get('Location')).toBe('/apprendre');
    const setCookie = response.headers.get('Set-Cookie');
    expect(setCookie).toMatch(/HttpOnly/);
    expect(setCookie).toMatch(/Secure/);
    expect(setCookie).toMatch(/SameSite=Strict/);
    expect(setCookie).toMatch(/Path=\//);
    const next = files();
    const page = await handle(nav('/', { Cookie: `${COOKIE}=${cookieOf(response)}` }), ENV, next);
    expect(page.status).toBe(200);
    expect(next).toHaveBeenCalledOnce();
    expect(page.headers.get('Content-Security-Policy')).toContain("script-src 'self'");
    expect(page.headers.get('X-Robots-Tag')).toContain('noindex');
    expect(page.headers.get('X-Frame-Options')).toBe('DENY');
  });

  it('refuses forged, altered, foreign, expired and far-future tokens', async () => {
    const now = Date.now();
    const good = await createToken(PASSWORD, now);
    expect(await verifyToken(good, PASSWORD, now)).not.toBeNull();
    const [exp, sig] = good.split('.');
    const tampered = [
      `${Number(exp) + 1}.${sig}`,
      `${exp}.${sig.slice(0, -1)}${sig.endsWith('A') ? 'B' : 'A'}`,
      await createToken('another password value', now),
      'garbage',
      '',
      `${exp}.${sig}.extra`
    ];
    for (const token of tampered) expect(await verifyToken(token, PASSWORD, now)).toBeNull();
    expect(await verifyToken(good, PASSWORD, now + (SESSION_DAYS + 1) * DAY * 1000)).toBeNull();
    const future = await createToken(PASSWORD, now + 30 * DAY * 1000);
    expect(await verifyToken(future, PASSWORD, now)).toBeNull();
    // Changing the password signs every device out.
    expect(await verifyToken(good, 'a brand new password', now)).toBeNull();
    const next = files();
    const response = await handle(nav('/', { Cookie: `${COOKIE}=${tampered[0]}` }), ENV, next);
    expect(response.status).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('blocks cross-site sign-in and never redirects outside Zina', async () => {
    expect((await handle(login(PASSWORD, {}, 'https://evil.example'), ENV, files())).status).toBe(403);
    const crossSite = new Request(`${ORIGIN}/__zina/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'null', 'Sec-Fetch-Site': 'cross-site' },
      body: `password=${encodeURIComponent(PASSWORD)}`
    });
    expect((await handle(crossSite, ENV, files())).status).toBe(403);
    // A real browser post under "Referrer-Policy: no-referrer" (Origin: null, same-origin fetch).
    const browserPost = new Request(`${ORIGIN}/__zina/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'null', 'Sec-Fetch-Site': 'same-origin' },
      body: `password=${encodeURIComponent(PASSWORD)}`
    });
    expect((await handle(browserPost, ENV, files())).status).toBe(303);
    for (const target of ['//evil.example/x', 'https://evil.example', '/\\evil.example', 'javascript:alert(1)', '/__zina/status']) {
      const response = await handle(login(PASSWORD, { next: target }), ENV, files());
      expect(response.headers.get('Location')).toBe('/');
    }
  });

  it('reports the session state and renews an ageing session', async () => {
    expect((await handle(new Request(`${ORIGIN}/__zina/status`), ENV, files())).status).toBe(401);
    const now = Date.now();
    const old = await createToken(PASSWORD, now - 40 * DAY * 1000);
    const fresh = await handle(new Request(`${ORIGIN}/__zina/status`, { headers: { Cookie: `${COOKIE}=${old}` } }), ENV, files());
    expect(fresh.status).toBe(200);
    const renewed = await handle(new Request(`${ORIGIN}/sw.js`, { headers: { Cookie: `${COOKIE}=${old}` } }), ENV, files(), now);
    expect(renewed.headers.get('Set-Cookie')).toMatch(/__Host-zina-session=\d+\./);
    expect(renewed.headers.get('Cache-Control')).toBe('no-cache');
  });

  it('signs out and keeps internal paths private', async () => {
    const token = await createToken(PASSWORD);
    const out = await handle(new Request(`${ORIGIN}/__zina/logout`, { method: 'POST', headers: { Origin: ORIGIN, Cookie: `${COOKIE}=${token}` } }), ENV, files());
    expect(out.headers.get('Set-Cookie')).toMatch(/Max-Age=0/);
    const next = files();
    expect((await handle(new Request(`${ORIGIN}/__zina/other`, { headers: { Cookie: `${COOKIE}=${token}` } }), ENV, next)).status).toBe(404);
    expect(next).not.toHaveBeenCalled();
  });
});
