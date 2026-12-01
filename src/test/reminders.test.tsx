import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { addPersonalReminder, getPrefs, updatePrefs } from '../features/reminders/store';
import { createChallenge } from '../features/challenges/store';
import { createBackup, parseBackup } from '../data/backup';
import { todayIso } from '../lib/days';

describe('reminder preferences', () => {
  it('are all off by default and saved one by one', async () => {
    const prefs = await getPrefs();
    expect([prefs.prayers.enabled, prefs.adhkarMorning.enabled, prefs.quran.enabled, prefs.challenges.enabled]).toEqual([false, false, false, false]);
    await updatePrefs((c) => ({ ...c, adhkarMorning: { enabled: true, time: '06:30' } }));
    expect((await getPrefs()).adhkarMorning).toEqual({ enabled: true, time: '06:30' });
    expect((await getPrefs()).adhkarEvening.enabled).toBe(false);
  });

  it('adds personal reminders and checks them in backups', async () => {
    await addPersonalReminder('Appeler maman', '19:00', [5, 1, 1]);
    expect((await getPrefs()).personal[0]).toMatchObject({ label: 'Appeler maman', days: [1, 5], enabled: true });
    const backup = JSON.parse(JSON.stringify(await createBackup()));
    expect((await parseBackup(JSON.stringify(backup))).tables.notificationPrefs).toHaveLength(1);
    backup.checksum = null;
    backup.tables.notificationPrefs[0].personal[0].time = '99:99';
    await expect(parseBackup(JSON.stringify(backup))).rejects.toThrow(/invalidStructure/);
  });
});

describe('Reminders screen', () => {
  it('says honestly that nothing is sent yet', async () => {
    renderApp('/rappels');
    expect(await screen.findByText(/aucune notification n’est encore envoyée/)).toBeInTheDocument();
    expect(screen.getByText(/ajoutée à l’écran d’accueil \(iOS 16.4/)).toBeInTheDocument();
  });

  it('suggests, without imposing, reminders for challenges that want one', async () => {
    await createChallenge({ title: 'Lecture', description: '', startDate: todayIso(), endDate: null, frequency: 'daily', timesPerWeek: 3, target: null, reminder: { enabled: true, time: '07:00' } });
    const user = userEvent.setup();
    renderApp('/rappels');
    expect(await screen.findByText(/Tu as 1 défi avec un rappel souhaité/)).toBeInTheDocument();
    expect((await getPrefs()).challenges.enabled).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Activer' }));
    await waitFor(async () => expect((await getPrefs()).challenges.enabled).toBe(true));
  });

  it('configures prayer reminders individually', async () => {
    const user = userEvent.setup();
    renderApp('/rappels');
    await user.click(await screen.findByRole('switch', { name: 'Rappels des prières' }));
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Moment du rappel' }), '10');
    await user.click(screen.getByRole('button', { name: 'Fajr' }));
    await waitFor(async () => {
      const prefs = await getPrefs();
      expect(prefs.prayers).toMatchObject({ enabled: true, minutesBefore: 10 });
      expect(prefs.prayers.perPrayer.fajr).toBe(false);
    });
  });
});
