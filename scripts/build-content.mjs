// Builds public/content/ from the downloaded sources, WITHOUT changing any text.
// Every text is copied verbatim; the script stops with an error if any check fails.
//
// Usage: node scripts/build-content.mjs <folder containing hadeethenc_{fr,en,ar}.download>
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = path.join(root, 'content-sources');
const out = path.join(root, 'public/content');
const hadithDir = process.argv[2];
if (!hadithDir) {
  console.error('Usage: node scripts/build-content.mjs <hadeethenc csv folder>');
  process.exit(1);
}
const retrieval = JSON.parse(readFileSync(path.join(src, 'RETRIEVAL.json'), 'utf8'));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const fail = (msg) => {
  throw new Error(`VÉRIFICATION ÉCHOUÉE : ${msg}`);
};
const write = (file, data) => {
  mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
  writeFileSync(path.join(out, file), JSON.stringify(data));
};

/** Minimal RFC 4180 CSV parser (quotes, doubled quotes, newlines inside fields). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.length > 1 || r[0] !== '');
}

const manifest = { builtAt: new Date().toISOString(), retrievedAt: retrieval.retrievedAt, sources: [] };

// ---------- Tanzil ----------
function readTanzil(file) {
  const buf = readFileSync(path.join(src, 'quran', file));
  const text = buf.toString('utf8');
  const lines = text.split('\n');
  const verses = [];
  const notice = [];
  for (const line of lines) {
    if (line.startsWith('#')) notice.push(line);
    else if (line.trim()) {
      const m = /^(\d+)\|(\d+)\|(.*)$/.exec(line);
      if (!m) fail(`${file} : ligne inattendue « ${line.slice(0, 40)} »`);
      verses.push({ sura: Number(m[1]), aya: Number(m[2]), text: m[3] });
    }
  }
  if (verses.length !== 6236) fail(`${file} : ${verses.length} versets au lieu de 6236`);
  const noticeText = notice.join('\n');
  if (!/License: Creative Commons Attribution 3\.0/.test(noticeText) || !/CHANGING IT IS NOT ALLOWED/.test(noticeText)) fail(`${file} : bloc de licence absent ou différent`);
  const version = /\(([^,]+), Version ([\d.]+)\)/.exec(noticeText);
  const suras = Array.from({ length: 114 }, () => []);
  for (const v of verses) {
    const list = suras[v.sura - 1];
    if (!list || v.aya !== list.length + 1) fail(`${file} : ordre inattendu en ${v.sura}:${v.aya}`);
    list.push(v.text);
  }
  return { suras, notice: noticeText, edition: version?.[1], version: version?.[2], sha256: sha256(buf) };
}

const uthmani = readTanzil('quran-uthmani.txt');
const clean = readTanzil('quran-simple-clean.txt');
const counts = uthmani.suras.map((s) => s.length);
clean.suras.forEach((s, i) => s.length !== counts[i] && fail(`texte simple : sourate ${i + 1} a ${s.length} versets`));

const tanzilLicense = 'Creative Commons Attribution 3.0 — copie à l’identique uniquement, modification interdite, source « Tanzil Project » indiquée avec un lien vers tanzil.net, notice de copyright conservée.';
write('quran/uthmani.json', { source: 'Tanzil Project', url: 'https://tanzil.net', edition: uthmani.edition, version: uthmani.version, license: tanzilLicense, notice: uthmani.notice, sha256: uthmani.sha256, suras: uthmani.suras });
write('quran/clean.json', { source: 'Tanzil Project', url: 'https://tanzil.net', edition: clean.edition, version: clean.version, license: tanzilLicense, notice: clean.notice, sha256: clean.sha256, purpose: 'search only', suras: clean.suras });
manifest.sources.push(
  { id: 'tanzil-uthmani', name: 'Tanzil — texte coranique Uthmani', version: uthmani.version, sha256: uthmani.sha256, url: retrieval.files['quran/quran-uthmani.txt'], license: tanzilLicense, verses: 6236 },
  { id: 'tanzil-clean', name: 'Tanzil — texte simple (recherche)', version: clean.version, sha256: clean.sha256, url: retrieval.files['quran/quran-simple-clean.txt'], license: tanzilLicense, verses: 6236 }
);

// ---------- Sura names (QuranEnc) ----------
const names = Object.fromEntries(['fr', 'en', 'ar'].map((l) => [l, JSON.parse(readFileSync(path.join(src, 'quran', `sowar_${l}.json`), 'utf8'))]));
const surahs = counts.map((ayahs, i) => {
  const n = String(i + 1);
  const name = { fr: names.fr[n], en: names.en[n], ar: names.ar[n] };
  if (!name.fr || !name.en || !name.ar) fail(`nom manquant pour la sourate ${n}`);
  return { number: i + 1, ayahs, name };
});
write('quran/surahs.json', { namesSource: 'QuranEnc.com (sowar_names)', countsSource: 'Tanzil Project', surahs });

// ---------- Translations (QuranEnc) ----------
const quranencTerms = [
  'No modification, addition, or deletion of the content.',
  'Clearly referring to the publisher and the source (QuranEnc.com).',
  'Mentioning the version number when re-publishing the translation.',
  'Keeping the transcript information inside the document.',
  'Notifying the source (QuranEnc.com) of any note on the translation.',
  'Updating the translation according to the latest version issued from the source (QuranEnc.com).',
  'Inappropriate advertisements must not be included when displaying translations of the meanings of the Noble Quran.'
];
const translations = [
  { key: 'french_rashid', language: 'fr', title: 'Rachid Maach', credit: 'Traduction de Rachid Maach (Rashid Ma’ash)' },
  { key: 'french_montada', language: 'fr', title: 'Noor International', credit: 'Traduction du Dr Nabil Rudwan, publiée par le Noor International Center' },
  { key: 'english_saheeh', language: 'en', title: 'Saheeh International', credit: 'Issued by Noor International Center (Saheeh International)' }
];
for (const tr of translations) {
  const buf = readFileSync(path.join(src, 'quran', `${tr.key}.csv`));
  const rows = parseCsv(buf.toString('utf8'));
  const info = rows[0][0];
  if (!info.includes(`Translation ID: ${tr.key}`) || !info.includes("PLEASE DON'T REMOVE THIS IMPORTANT INFORMATION")) fail(`${tr.key} : bloc d’information absent`);
  const version = /\(v([\d.]+)-csv/.exec(info)?.[1];
  const header = rows[1];
  if (header.join(',') !== 'id,sura,aya,translation,footnotes') fail(`${tr.key} : colonnes inattendues ${header}`);
  const suras = counts.map((n) => Array.from({ length: n }, () => null));
  for (const r of rows.slice(2)) {
    const [, sura, aya, text, footnotes] = r;
    const s = Number(sura);
    const a = Number(aya);
    if (!suras[s - 1] || a < 1 || a > counts[s - 1]) fail(`${tr.key} : verset inconnu ${sura}:${aya}`);
    if (suras[s - 1][a - 1] !== null) fail(`${tr.key} : doublon ${sura}:${aya}`);
    if (!text.trim()) fail(`${tr.key} : traduction vide en ${sura}:${aya}`);
    suras[s - 1][a - 1] = footnotes ? [text, footnotes] : [text];
  }
  suras.forEach((list, i) => list.forEach((v, j) => v === null && fail(`${tr.key} : verset manquant ${i + 1}:${j + 1}`)));
  const sum = sha256(buf);
  write(`quran/tr-${tr.key}.json`, { key: tr.key, language: tr.language, title: tr.title, credit: tr.credit, publisher: 'QuranEnc.com', url: `https://quranenc.com/fr/browse/${tr.key}`, version, info, terms: quranencTerms, sha256: sum, suras });
  manifest.sources.push({ id: tr.key, name: `QuranEnc — ${tr.title}`, version, sha256: sum, url: retrieval.files[`quran/${tr.key}.csv`], license: quranencTerms.join(' '), verses: 6236 });
}

// ---------- HadeethEnc ----------
const catDir = path.join(src, 'hadith', 'cats');
const catLists = {};
for (const file of readdirSync(catDir)) {
  const [id, lang] = file.replace('.json', '').split('_');
  const data = JSON.parse(readFileSync(path.join(catDir, file), 'utf8')).data ?? [];
  catLists[id] ??= {};
  catLists[id][lang] = data.map((h) => h.id);
}
const catTitles = Object.fromEntries(['fr', 'en', 'ar'].map((l) => [l, Object.fromEntries(JSON.parse(readFileSync(path.join(src, 'hadith', `categories_${l}.json`), 'utf8')).map((c) => [c.id, c])) ]));
const categories = Object.keys(catLists)
  .sort((a, b) => Number(a) - Number(b))
  .map((id) => ({
    id,
    parent: catTitles.ar[id]?.parent_id ?? null,
    title: { fr: catTitles.fr[id]?.title ?? null, en: catTitles.en[id]?.title ?? null, ar: catTitles.ar[id]?.title ?? null },
    hadiths: [...new Set([...(catLists[id].ar ?? []), ...(catLists[id].fr ?? []), ...(catLists[id].en ?? [])])]
  }));
const wanted = new Set(categories.flatMap((c) => c.hadiths));

const hadeethencTerms = ['Do not modify, add to or delete from the content.', 'Clearly cite the publisher and the source (HadeethEnc.com) and link to the hadith page.', 'Mention the translation version when republishing.'];
const available = {};
for (const lang of ['fr', 'en', 'ar']) {
  const buf = readFileSync(path.join(hadithDir, `hadeethenc_${lang}.download`));
  const sum = sha256(buf);
  if (sum !== retrieval.hadeethencCsvSha256[lang]) fail(`HadeethEnc ${lang} : empreinte différente du fichier téléchargé`);
  const rows = parseCsv(buf.toString('utf8'));
  const info = rows[0][0];
  if (!info.includes("PLEASE DON'T REMOVE THIS IMPORTANT INFORMATION")) fail(`HadeethEnc ${lang} : bloc d’information absent`);
  const version = /\(v([\d.]+)\)/.exec(info)?.[1];
  const header = rows[1];
  const hadiths = {};
  for (const r of rows.slice(2)) {
    const h = Object.fromEntries(header.map((k, i) => [k, r[i] ?? '']));
    if (!wanted.has(h.id)) continue;
    for (const required of ['title', 'hadith_text', 'grade', 'takhrij', 'link']) if (!h[required]?.trim()) fail(`HadeethEnc ${lang} ${h.id} : champ « ${required} » vide`);
    if (!/^https:\/\/hadeethenc\.com\/[a-z]+\/browse\/hadith\/\d+$/.test(h.link)) fail(`HadeethEnc ${lang} ${h.id} : lien inattendu`);
    delete h.lang;
    hadiths[h.id] = h;
  }
  available[lang] = Object.keys(hadiths);
  write(`hadith/${lang}.json`, { source: 'HadeethEnc.com', language: lang, version, info, terms: hadeethencTerms, sha256: sum, hadiths });
  manifest.sources.push({ id: `hadeethenc-${lang}`, name: `HadeethEnc — ${lang}`, version, sha256: sum, url: `https://hadeethenc.com/fr/browse/download/${lang}/csv`, license: hadeethencTerms.join(' '), hadiths: Object.keys(hadiths).length });
}
write('hadith/categories.json', { source: 'HadeethEnc.com (catégories)', categories: categories.map((c) => ({ ...c, hadiths: c.hadiths.filter((id) => available.ar.includes(id) || available.fr.includes(id) || available.en.includes(id)) })) });
write('manifest.json', manifest);
console.log('Contenus construits et vérifiés :');
for (const s of manifest.sources) console.log(` - ${s.name} v${s.version} (${s.verses ?? s.hadiths} éléments) sha256 ${s.sha256.slice(0, 12)}…`);
