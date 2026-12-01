import type { Language } from '../../i18n';
import type { PrayerLocation } from './prayerSettings';

/**
 * Offline city search. The list (GeoNames, CC BY 4.0) ships with the app and is
 * only loaded when needed. Searching never contacts any external service.
 */
export interface City {
  id: number;
  name: string;
  ascii: string;
  fr: string;
  ar: string;
  country: string;
  region: string;
  lat: number;
  lon: number;
  timezone: string;
  population: number;
  /** Normalised text used for matching. */
  haystack: string[];
}

interface CitiesFile {
  dumpDate: string;
  regions: string[];
  timezones: string[];
  cities: Array<[number, string, string, string, string, string, number, number, number, number, number]>;
}

export const CITIES_URL = '/data/cities.json';

export const normalizeSearch = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[ً-ٰٟ]/g, '') // Arabic short vowels
    .replace(/[-'’.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase();

let cache: Promise<{ cities: City[]; dumpDate: string }> | null = null;

export function parseCities(file: CitiesFile): { cities: City[]; dumpDate: string } {
  const cities = file.cities.map(([id, name, ascii, fr, ar, country, region, lat, lon, tz, population]) => {
    const names = [name, ascii || name, fr, ar].filter(Boolean);
    return {
      id,
      name,
      ascii: ascii || name,
      fr,
      ar,
      country,
      region: file.regions[region] ?? '',
      lat,
      lon,
      timezone: file.timezones[tz] ?? 'UTC',
      population,
      haystack: [...new Set(names.map(normalizeSearch))]
    };
  });
  return { cities, dumpDate: file.dumpDate };
}

export function loadCities(fetcher: typeof fetch = fetch): Promise<{ cities: City[]; dumpDate: string }> {
  cache ??= fetcher(CITIES_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`cities: HTTP ${response.status}`);
      return response.json() as Promise<CitiesFile>;
    })
    .then(parseCities)
    .catch((error: unknown) => {
      cache = null; // allow a retry
      throw error;
    });
  return cache;
}

/** Matches the start of a name first, then the start of a word, then anywhere; larger cities first. */
export function searchCities(cities: City[], query: string, limit = 20): City[] {
  const q = normalizeSearch(query);
  if (q.length < 2) return [];
  const scored: Array<[number, City]> = [];
  for (const city of cities) {
    let best = -1;
    for (const name of city.haystack) {
      if (name === q) best = Math.max(best, 3);
      else if (name.startsWith(q)) best = Math.max(best, 2);
      else if (name.includes(` ${q}`)) best = Math.max(best, 1);
      else if (q.length >= 3 && name.includes(q)) best = Math.max(best, 0);
    }
    if (best >= 0) scored.push([best, city]);
  }
  // The list is already sorted by population: a stable sort on the score keeps that order.
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map(([, city]) => city);
}

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function nearestCity(cities: City[], point: { lat: number; lon: number }): City | undefined {
  let best: City | undefined;
  let bestDistance = Infinity;
  for (const city of cities) {
    const d = distanceKm(point, city);
    if (d < bestDistance) {
      bestDistance = d;
      best = city;
    }
  }
  return best;
}

export function cityToLocation(city: City): PrayerLocation {
  return {
    name: city.name,
    nameFr: city.fr,
    nameAr: city.ar,
    country: city.country,
    region: city.region,
    lat: city.lat,
    lon: city.lon,
    timezone: city.timezone,
    source: 'list'
  };
}

export function cityLabel(city: City, language: Language): string {
  if (language === 'fr' && city.fr) return city.fr;
  if (language === 'ar' && city.ar) return city.ar;
  return city.name;
}

export function countryName(code: string, language: Language): string {
  try {
    return new Intl.DisplayNames([language], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** GeoNames dump date of public/data/cities.json (checked by a test). */
export const CITIES_VERSION = '2026-12-01';

/** Test helper: forget the loaded list. */
export function resetCitiesCache() {
  cache = null;
}
