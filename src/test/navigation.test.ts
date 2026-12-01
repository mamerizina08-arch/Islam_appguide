import { describe, expect, it } from 'vitest';
import { isPathActive, quickAccess, rail, rubriqueGroups, sections, sidebar, tabBar } from '../app/navigation';
import fr from '../i18n/locales/fr.json';
import en from '../i18n/locales/en.json';
import ar from '../i18n/locales/ar.json';

const lookup = (dict: unknown, key: string) =>
  key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), dict);

describe('navigation', () => {
  it('has exactly the 5 validated iPhone tabs, in order', () => {
    expect(tabBar.map((tab) => tab.section.id)).toEqual(['home', 'quran', 'dhikrDouas', 'rubriques', 'mySpace']);
  });

  it('keeps the right tab active on sub-pages', () => {
    expect(isPathActive('/', ['/'])).toBe(true);
    expect(isPathActive('/coran', ['/'])).toBe(false);
    expect(isPathActive('/defis/abc', ['/defis'])).toBe(true);
    expect(isPathActive('/defisx', ['/defis'])).toBe(false);
  });

  it('makes every main section reachable from the Rubriques page or a tab (no imposed path)', () => {
    const reachable = new Set([...rubriqueGroups.flatMap((group) => group.items.map((item) => item.path)), ...tabBar.map((tab) => tab.section.path)]);
    const required = ['quran', 'invocations', 'dhikr', 'names', 'prophets', 'learn', 'pray', 'arabic', 'prayers', 'challenges', 'goals', 'calendar', 'review', 'mySpace'] as const;
    for (const id of required) expect(reachable.has(sections[id].path)).toBe(true);
  });

  it('has a translation for every navigation label in the three languages', () => {
    const keys = new Set<string>();
    const all = [...Object.values(sections), ...rail.main, ...quickAccess];
    for (const s of all) [s.label, s.shortLabel, s.sidebarLabel, s.intro].forEach((key) => key && keys.add(key));
    sidebar.forEach((group) => group.title && keys.add(group.title));
    rubriqueGroups.forEach((group) => keys.add(group.title));
    for (const key of keys) {
      for (const [name, dict] of Object.entries({ fr, en, ar })) {
        expect(typeof lookup(dict, key), `${name}: ${key}`).toBe('string');
      }
    }
  });
});

describe('translations', () => {
  const flatten = (node: unknown, prefix = ''): string[] =>
    node && typeof node === 'object'
      ? Object.entries(node as Record<string, unknown>).flatMap(([key, value]) => flatten(value, prefix ? `${prefix}.${key}` : key))
      : [prefix];

  const base = (key: string) => key.replace(/_(zero|one|two|few|many|other)$/, '');

  it('English and Arabic cover every French key', () => {
    const frKeys = new Set(flatten(fr).map(base));
    for (const [name, dict] of Object.entries({ en, ar })) {
      const keys = new Set(flatten(dict).map(base));
      for (const key of frKeys) expect(keys.has(key), `${name} is missing ${key}`).toBe(true);
    }
  });
});
