import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { getSettings, updatePrayerSettings } from '../data/settings';
import { getPrayersDone } from '../data/prayerLogs';
import { resetCitiesCache } from '../features/prayers/cities';
import { dateInZone } from '../features/prayers/prayerTimes';
import { PARIS, mockCitiesFetch } from './fixtures';

beforeEach(() => {
  resetCitiesCache();
  vi.stubGlobal('fetch', mockCitiesFetch());
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Prayers on the dashboard', () => {
  it('invites to choose a city when none is set', async () => {
    renderApp('/');
    expect(await screen.findByText('Choisis ta ville')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Choisir ma ville' })).toHaveAttribute('href', '/prieres/reglages');
  });

  it('shows real times once a city is set, and saves a ticked prayer', async () => {
    await updatePrayerSettings({ location: PARIS });
    const user = userEvent.setup();
    renderApp('/');
    const tracking = await screen.findByRole('list', { name: 'Suivi des prières du jour' });
    const buttons = within(tracking).getAllByRole('button');
    expect(buttons).toHaveLength(5);
    expect(screen.getByText(/Paris · Ligue islamique mondiale/)).toBeInTheDocument();

    const fajr = within(tracking).getByRole('button', { name: /^Fajr à \d{2} h \d{2}$/ });
    await user.click(fajr);
    const today = dateInZone(new Date(), 'Europe/Paris');
    await waitFor(async () => expect(await getPrayersDone(today)).toEqual(['fajr']));
    await waitFor(() => expect(fajr).toHaveAttribute('aria-pressed', 'true'));
  });
});

describe('Prayer settings', () => {
  it('finds a city offline and saves it', async () => {
    const user = userEvent.setup();
    renderApp('/prieres/reglages');
    await user.type(await screen.findByLabelText('Rechercher une ville'), 'londres');
    const results = await screen.findByRole('list', { name: 'Résultats de la recherche' });
    await user.click(within(results).getByRole('button', { name: /Londres/ }));
    await waitFor(async () => expect((await getSettings()).prayer.location).toMatchObject({ name: 'London', timezone: 'Europe/London', source: 'list' }));
    expect(await screen.findByText('Lieu actuel : Londres')).toBeInTheDocument();
  });

  it('uses the GPS only when asked, rounded to about 1 km, and never sends it anywhere', async () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) =>
      success({ coords: { latitude: 48.85661, longitude: 2.35222 } } as GeolocationPosition)
    );
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
    const fetchSpy = mockCitiesFetch();
    vi.stubGlobal('fetch', fetchSpy);

    const user = userEvent.setup();
    renderApp('/prieres/reglages');
    await screen.findByRole('button', { name: 'Utiliser ma position' });
    expect(getCurrentPosition).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Utiliser ma position' }));

    await waitFor(async () => expect((await getSettings()).prayer.location).toMatchObject({ lat: 48.86, lon: 2.35, source: 'gps', name: 'Paris' }));
    // The only network request is the app's own city list: no coordinates are sent.
    for (const call of fetchSpy.mock.calls as unknown as Array<[string]>) expect(String(call[0])).toMatch(/^\/(data|content)\//);
    expect(await screen.findByText('Lieu actuel : Ma position (près de Paris)')).toBeInTheDocument();
  });

  it('explains when location access is refused', async () => {
    const getCurrentPosition = vi.fn((_ok: PositionCallback, fail: PositionErrorCallback) =>
      fail({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError)
    );
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
    const user = userEvent.setup();
    renderApp('/prieres/reglages');
    await user.click(await screen.findByRole('button', { name: 'Utiliser ma position' }));
    expect(await screen.findByText(/La localisation a été refusée/)).toBeInTheDocument();
  });

  it('changes the calculation method and the Asr opinion', async () => {
    const user = userEvent.setup();
    renderApp('/prieres/reglages');
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Méthode de calcul' }), 'UmmAlQura');
    await waitFor(async () => expect((await getSettings()).prayer.method).toBe('UmmAlQura'));
    expect(await screen.findByText('Fajr 18.5° · Isha 90 min après le Maghrib')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /Avis hanafite/ }));
    await waitFor(async () => expect((await getSettings()).prayer.madhab).toBe('hanafi'));
  });

  it('shows the GeoNames attribution', async () => {
    renderApp('/prieres/reglages');
    expect(await screen.findByText(/Données des villes\s*: GeoNames \(licence CC BY 4.0\)/)).toBeInTheDocument();
  });
});

describe('Prayers page', () => {
  it('lists the day with sunrise and shows the Qibla direction', async () => {
    await updatePrayerSettings({ location: PARIS });
    renderApp('/prieres');
    expect(await screen.findByText('Lever du soleil')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Direction de la Qibla : 119 degrés depuis le nord' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Activer la boussole' })).toBeInTheDocument();
  });
});
