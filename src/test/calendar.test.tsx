import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { currentOrNextRamadan, hijriParts, ramadanOf } from '../lib/hijri';
import { addRamadanGoal, loadRamadan, setReadingPlan, updateRamadanDay } from '../features/calendar/ramadanStore';
import { getSettings, updateSettings } from '../data/settings';
import { createBackup, parseBackup } from '../data/backup';
import { todayIso } from '../lib/days';

describe('Hijri calendar (Umm al-Qura, from the browser)', () => {
  it('converts a Gregorian day, with the user’s adjustment', () => {
    expect(hijriParts('2026-12-01')).toEqual({ day: 21, month: 6, year: 1448 });
    expect(hijriParts('2026-12-01', 1)).toEqual({ day: 22, month: 6, year: 1448 });
  });

  it('finds the days of Ramadan 1448', () => {
    const ramadan = ramadanOf(1448, '2026-12-01');
    expect(ramadan.days[0]).toBe('2027-02-08');
    expect(ramadan.days.length).toBeGreaterThanOrEqual(29);
    expect(ramadan.days.length).toBeLessThanOrEqual(30);
    expect(currentOrNextRamadan('2026-12-01').year).toBe(1448);
    expect(currentOrNextRamadan('2027-02-20').year).toBe(1448);
    expect(currentOrNextRamadan('2027-03-20').year).toBe(1449);
  });
});

describe('Ramadan storage', () => {
  it('saves two-state ticks, reading, plan and goals', async () => {
    await updateRamadanDay(1448, 1, '2027-02-08', { fasted: true });
    await updateRamadanDay(1448, 1, '2027-02-08', { reading: 20 });
    await updateRamadanDay(1448, 2, '2027-02-09', { reading: 99999 });
    await setReadingPlan(1448, 604, 'pages');
    await addRamadanGoal(1448, 'Lire chaque jour');
    const data = await loadRamadan(1448);
    expect(data.byDay.get(1)).toMatchObject({ fasted: true, nightPrayer: false, reading: 20 });
    expect(data.byDay.get(2)?.reading).toBe(1000);
    expect(data.plan).toMatchObject({ readingTarget: 604, unit: 'pages' });
    expect(data.goals[0]?.title).toBe('Lire chaque jour');
  });

  it('is saved in backups and checked on import', async () => {
    await updateRamadanDay(1448, 3, '2027-02-10', { nightPrayer: true });
    const backup = JSON.parse(JSON.stringify(await createBackup()));
    expect((await parseBackup(JSON.stringify(backup))).tables.ramadanDays).toHaveLength(1);
    backup.checksum = null;
    backup.tables.ramadanDays[0].day = 45;
    await expect(parseBackup(JSON.stringify(backup))).rejects.toThrow(/invalidStructure/);
  });
});

describe('Calendar and Ramadan screens', () => {
  it('shows the month with Gregorian and Hijri days, today marked', async () => {
    renderApp('/calendrier');
    const todayCell = await screen.findByRole('gridcell', { current: 'date' });
    const h = hijriParts(todayIso());
    expect(todayCell).toHaveAccessibleName(new RegExp(`${h.day} .+ ${h.year}$`));
    expect(screen.getByText(/seront ajoutés à l’étape 4/)).toBeInTheDocument();
  });

  it('turns the Ramadan space on, then opens it', async () => {
    const user = userEvent.setup();
    renderApp('/calendrier');
    await user.click(await screen.findByRole('switch', { name: /Activer l’espace Ramadan/ }));
    await waitFor(async () => expect((await getSettings()).ramadanEnabled).toBe(true));
    await user.click(await screen.findByRole('link', { name: /Ramadan \d{4}/ }));
    expect(await screen.findByRole('heading', { level: 1, name: /^Ramadan \d{4}$/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Les dix dernières nuits' })).toBeInTheDocument();
    expect(screen.getByText(/Dates calculées selon le calendrier Umm al-Qura/)).toBeInTheDocument();
  });

  it('never lets future days be ticked', async () => {
    await updateSettings({ ramadanEnabled: true });
    const ramadan = currentOrNextRamadan(todayIso());
    renderApp('/ramadan');
    const today = todayIso();
    const futureIndex = ramadan.days.findIndex((day) => day > today);
    const index = futureIndex >= 0 ? futureIndex + 1 : ramadan.days.length;
    const button = await screen.findByRole('button', { name: `Jeûne du jour ${index}` });
    if (futureIndex >= 0) expect(button).toBeDisabled();
    else expect(button).toBeEnabled();
  });
});
