import { vi } from 'vitest';
import { servePublicFiles } from './setup';
import type { PrayerLocation } from '../features/prayers/prayerSettings';

export const PARIS: PrayerLocation = {
  name: 'Paris',
  nameFr: '',
  nameAr: 'باريس',
  country: 'FR',
  region: 'Île-de-France',
  lat: 48.8534,
  lon: 2.3488,
  timezone: 'Europe/Paris',
  source: 'list'
};

/** A tiny city file in the same format as public/data/cities.json. */
export const CITIES_FIXTURE = {
  source: 'test',
  license: 'test',
  dumpDate: '2026-12-01',
  fields: [],
  regions: ['England', 'Cairo', 'Île-de-France', 'Auvergne-Rhône-Alpes'],
  timezones: ['Europe/London', 'Africa/Cairo', 'Europe/Paris'],
  cities: [
    [360630, 'Cairo', '', 'Le Caire', 'القاهرة', 'EG', 1, 30.0626, 31.2497, 1, 9606916],
    [2643743, 'London', '', 'Londres', 'لندن', 'GB', 0, 51.5085, -0.1257, 0, 8961989],
    [2988507, 'Paris', '', '', 'باريس', 'FR', 2, 48.8534, 2.3488, 2, 2138551],
    [2996944, 'Lyon', '', '', 'ليون', 'FR', 3, 45.7485, 4.8467, 2, 522969],
    [2990440, 'Évian-les-Bains', 'Evian-les-Bains', '', '', 'FR', 3, 46.4005, 6.5898, 2, 9000]
  ]
};

export function mockCitiesFetch() {
  return vi.fn(async (input: unknown) =>
    String(input).includes('/data/cities.json')
      ? new Response(JSON.stringify(CITIES_FIXTURE), { status: 200, headers: { 'Content-Type': 'application/json' } })
      : (servePublicFiles(String(input)) ?? new Response('', { status: 404 }))
  );
}
