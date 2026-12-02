// Writes dist/_headers (Cloudflare Pages) and robots.txt after the build. On the personal
// deployment the password function also sends these headers (server/security.js),
// because Cloudflare does not apply _headers to responses that go through Functions.
import { readFileSync, writeFileSync } from 'node:fs';
import { SECURITY_HEADERS } from '../server/security.js';

const html = readFileSync('dist/index.html', 'utf8');
if (/<script(?![^>]*\bsrc=)[^>]*>/.test(html)) {
  throw new Error('index.html contains an inline script: the Content-Security-Policy forbids it.');
}

const lines = Object.entries(SECURITY_HEADERS).map(([k, v]) => `  ${k}: ${v}`).join('\n');
const headers = `/*
${lines}

/sw.js
  Cache-Control: no-cache

/index.html
  Cache-Control: no-cache

/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;
writeFileSync('dist/_headers', headers);
writeFileSync('dist/robots.txt', 'User-agent: *\nDisallow: /\n');
console.log('_headers and robots.txt written');
