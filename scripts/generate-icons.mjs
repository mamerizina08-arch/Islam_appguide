// Renders public/icon.svg into the PNG sizes required by iOS and the PWA manifest.
// Usage: node scripts/generate-icons.mjs
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const svg = await readFile(path.join(root, 'public/icon.svg'), 'utf8');
const fontCss = path.join(root, 'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-italic.woff2');

const targets = [
  { file: 'icon-192.png', size: 192, padding: 0 },
  { file: 'icon-512.png', size: 512, padding: 0 },
  { file: 'apple-touch-icon.png', size: 180, padding: 0, square: true },
  { file: 'icon-512-maskable.png', size: 512, padding: 0.12, square: true }
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { file, size, padding, square } of targets) {
  await page.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - padding * 2));
  const body = square ? svg.replace('rx="112"', 'rx="0"') : svg;
  await page.setContent(`<!doctype html><html><head><style>
    @font-face { font-family: 'Cormorant Garamond'; font-style: italic; font-weight: 500; src: url('file://${fontCss}') format('woff2'); }
    html,body{margin:0;width:${size}px;height:${size}px;background:${square ? '#FAF6F0' : 'transparent'};display:flex;align-items:center;justify-content:center}
    svg{width:${inner}px;height:${inner}px}
  </style></head><body>${body}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, 'public', file), omitBackground: !square });
  console.log('wrote', file);
}
await browser.close();
