import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(resolve(process.cwd(), p), 'utf8');
const json = (p: string) => JSON.parse(read(p));

describe('Quran text is exactly the Tanzil file', () => {
  for (const [file, raw] of [
    ['public/content/quran/uthmani.json', 'content-sources/quran/quran-uthmani.txt'],
    ['public/content/quran/clean.json', 'content-sources/quran/quran-simple-clean.txt']
  ] as const) {
    it(`${file} matches ${raw} verse by verse, character by character`, () => {
      const lines = read(raw)
        .split('\n')
        .filter((l) => /^\d+\|\d+\|/.test(l));
      const data = json(file);
      const flat: string[] = data.suras.flatMap((s: string[], i: number) => s.map((v, j) => `${i + 1}|${j + 1}|${v}`));
      expect(flat).toEqual(lines);
      expect(flat).toHaveLength(6236);
      expect(data.notice).toContain('CHANGING IT IS NOT ALLOWED');
      expect(read(raw)).toContain(data.notice);
    });
  }

  it('has 114 surahs whose verse counts add up to 6236', () => {
    const { surahs } = json('public/content/quran/surahs.json');
    expect(surahs).toHaveLength(114);
    expect(surahs.reduce((sum: number, s: { ayahs: number }) => sum + s.ayahs, 0)).toBe(6236);
    expect(surahs[1].ayahs).toBe(json('public/content/quran/uthmani.json').suras[1].length);
  });
});

describe('Translations are exactly the QuranEnc files', () => {
  for (const key of ['french_rashid', 'french_montada', 'english_saheeh']) {
    it(`${key}: every verse and note appears verbatim in the original file, with version and info block`, () => {
      const raw = read(`content-sources/quran/${key}.csv`);
      const tr = json(`public/content/quran/tr-${key}.json`);
      expect(raw).toContain(`(v${tr.version}-csv`);
      expect(raw.startsWith(`"${tr.info.replace(/"/g, '""')}"`)).toBe(true);
      let count = 0;
      for (const sura of tr.suras) {
        for (const [text, notes] of sura) {
          expect(raw.includes(text.replace(/"/g, '""'))).toBe(true);
          if (notes) expect(raw.includes(notes.replace(/"/g, '""'))).toBe(true);
          count += 1;
        }
      }
      expect(count).toBe(6236);
    });
  }
});

describe('Hadiths keep their grade, source and link', () => {
  for (const lang of ['fr', 'en', 'ar']) {
    it(`${lang}: every hadith has a grade, a source, its own HadeethEnc link and a version`, () => {
      const file = json(`public/content/hadith/${lang}.json`);
      expect(file.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(file.info).toContain("PLEASE DON'T REMOVE THIS IMPORTANT INFORMATION");
      for (const [id, h] of Object.entries<Record<string, string>>(file.hadiths)) {
        expect(h.id).toBe(id);
        expect(h.grade!.trim().length).toBeGreaterThan(0);
        expect(h.takhrij!.trim().length).toBeGreaterThan(0);
        expect(h.link).toBe(`https://hadeethenc.com/${lang}/browse/hadith/${id}`);
      }
    });
  }

  it('every hadith listed in a category exists in at least one language', () => {
    const { categories } = json('public/content/hadith/categories.json');
    const ids = new Set(['fr', 'en', 'ar'].flatMap((l) => Object.keys(json(`public/content/hadith/${l}.json`).hadiths)));
    for (const c of categories) for (const id of c.hadiths) expect(ids.has(id)).toBe(true);
  });
});
