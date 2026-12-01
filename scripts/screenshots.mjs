// Takes screenshots of the built app on iPhone, iPad and computer sizes (French and Arabic).
// Usage: npm run build && npm run screenshots   (starts `vite preview` itself)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, 'screenshots');
const PORT = 4179;
const base = `http://localhost:${PORT}`;

const viewports = {
  iphone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  ipad: { viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 } }
};

const shots = [
  { name: 'accueil-iphone', viewport: 'iphone', path: '/' },
  { name: 'rubriques-iphone', viewport: 'iphone', path: '/rubriques' },
  { name: 'accueil-iphone-arabe', viewport: 'iphone', path: '/', language: 'ar' },
  { name: 'accueil-ipad', viewport: 'ipad', path: '/' },
  { name: 'accueil-ordinateur', viewport: 'desktop', path: '/' },
  { name: 'accueil-ordinateur-arabe', viewport: 'desktop', path: '/', language: 'ar' },
  { name: 'parametres-iphone', viewport: 'iphone', path: '/parametres' },
  { name: 'accueil-iphone-sombre', viewport: 'iphone', path: '/', colorScheme: 'dark' },
  { name: 'rubriques-iphone-sombre', viewport: 'iphone', path: '/rubriques', colorScheme: 'dark' },
  { name: 'parametres-iphone-sombre', viewport: 'iphone', path: '/parametres', colorScheme: 'dark' },
  { name: 'accueil-iphone-arabe-sombre', viewport: 'iphone', path: '/', language: 'ar', colorScheme: 'dark' },
  { name: 'accueil-ipad-sombre', viewport: 'ipad', path: '/', colorScheme: 'dark' },
  { name: 'accueil-ordinateur-sombre', viewport: 'desktop', path: '/', colorScheme: 'dark' },
  { name: 'prieres-iphone', viewport: 'iphone', path: '/prieres' },
  { name: 'prieres-reglages-iphone', viewport: 'iphone', path: '/prieres/reglages' },
  { name: 'prieres-iphone-sombre', viewport: 'iphone', path: '/prieres', colorScheme: 'dark' },
  { name: 'prieres-iphone-arabe', viewport: 'iphone', path: '/prieres', language: 'ar' },
  { name: 'prieres-ordinateur', viewport: 'desktop', path: '/prieres' }
];

/** Chooses Paris through the real settings screen, so captures show real prayer times. */
async function choosePrayerCity(page) {
  await page.goto(`${base}/prieres/reglages`, { waitUntil: 'networkidle' });
  await page.locator('#city-search').fill('Paris');
  await page.locator('[class*="results"] button').first().click();
  await page.waitForFunction(() => !document.querySelector('[class*="results"]'));
}

const server = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'pipe' });
await new Promise((resolve, reject) => {
  server.stdout.on('data', (chunk) => String(chunk).includes(String(PORT)) && resolve());
  server.on('exit', (code) => reject(new Error(`vite preview exited with ${code}`)));
});

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const scale = Number(process.env.SCALE ?? 2);
try {
  for (const shot of shots) {
    const context = await browser.newContext({ ...viewports[shot.viewport], deviceScaleFactor: scale, colorScheme: shot.colorScheme ?? 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    await context.addInitScript(({ language, firstName }) => {
      localStorage.setItem('zina.firstName', firstName);
      if (language) localStorage.setItem('zina.language', language);
    }, { language: shot.language ?? null, firstName: shot.language === 'ar' ? 'أمينة' : 'Amina' });
    const page = await context.newPage();
    await choosePrayerCity(page);
    await page.goto(base + shot.path, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    // Full-page captures would freeze the fixed tab bar mid-page: pin it to the bottom of the page instead.
    await page.addStyleTag({ content: '#root > div { position: relative; } nav[class*="tabBar"] { position: absolute !important; }' });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(outDir, `${shot.name}.png`), fullPage: true });
    console.log('saved', shot.name);
    await context.close();
  }
} finally {
  await browser.close();
  server.kill();
}
