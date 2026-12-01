// Builds public/data/cities.json from the GeoNames dump (CC BY 4.0, https://www.geonames.org).
//
// Input folder must contain (from https://download.geonames.org/export/dump/):
//   cities5000.txt            all cities with a population > 5000 (unzipped cities5000.zip)
//   admin1CodesASCII.txt      region names
//   altnames-fr-ar.tsv        French and Arabic names, filtered from alternateNamesV2.zip:
//     unzip -p alternateNamesV2.zip alternateNamesV2.txt | awk -F'\t' 'NR==FNR{ids[$1]=1;next}
//       ($3=="fr"||$3=="ar") && ($2 in ids) && $7!="1" && $8!="1" && $10==""' ids.txt - > altnames-fr-ar.tsv
//     (ids.txt = first column of cities5000.txt)
//
// Usage: node scripts/build-cities.mjs <input-folder> <geonames-dump-date YYYY-MM-DD>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [inputDir, dumpDate] = process.argv.slice(2);
if (!inputDir || !/^\d{4}-\d{2}-\d{2}$/.test(dumpDate ?? '')) {
  console.error('Usage: node scripts/build-cities.mjs <input-folder> <YYYY-MM-DD>');
  process.exit(1);
}
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lines = (file) => readFileSync(path.join(inputDir, file), 'utf8').split('\n').filter(Boolean);

// Region names, keyed "CC.code".
const admin1 = new Map(lines('admin1CodesASCII.txt').map((line) => {
  const [code, name] = line.split('\t');
  return [code, name];
}));

// French / Arabic names: prefer the "preferred" flag, else the first one.
const localized = new Map();
for (const line of lines('altnames-fr-ar.tsv')) {
  const [, id, lang, name, preferred] = line.split('\t');
  const key = `${id}:${lang}`;
  const current = localized.get(key);
  if (!current || (preferred === '1' && !current.preferred)) localized.set(key, { name, preferred: preferred === '1' });
}

const timezones = [];
const tzIndex = new Map();
const regions = [];
const regionIndex = new Map();
const indexOf = (map, list, value) => {
  if (!value) return -1;
  if (!map.has(value)) {
    map.set(value, list.length);
    list.push(value);
  }
  return map.get(value);
};

const round = (n) => Math.round(Number(n) * 1e4) / 1e4;
const cities = [];
for (const line of lines('cities5000.txt')) {
  const c = line.split('\t');
  const [id, name, ascii, , lat, lon, , , cc, , admin1Code, , , , population, , , timezone] = c;
  if (!timezone) continue; // a city without a time zone cannot have prayer times displayed correctly
  const fr = localized.get(`${id}:fr`)?.name ?? '';
  const ar = localized.get(`${id}:ar`)?.name ?? '';
  cities.push([
    Number(id),
    name,
    ascii === name ? '' : ascii,
    fr === name ? '' : fr,
    ar,
    cc,
    indexOf(regionIndex, regions, admin1.get(`${cc}.${admin1Code}`)),
    round(lat),
    round(lon),
    indexOf(tzIndex, timezones, timezone),
    Number(population) || 0
  ]);
}
cities.sort((a, b) => b[10] - a[10]); // most populated first: better search ranking

const output = {
  source: 'GeoNames (https://www.geonames.org), cities5000',
  license: 'Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/)',
  dumpDate,
  fields: ['id', 'name', 'ascii', 'fr', 'ar', 'country', 'region', 'lat', 'lon', 'timezone', 'population'],
  regions,
  timezones,
  cities
};
mkdirSync(path.join(root, 'public/data'), { recursive: true });
writeFileSync(path.join(root, 'public/data/cities.json'), JSON.stringify(output));
console.log(`${cities.length} cities, ${regions.length} regions, ${timezones.length} time zones`);
