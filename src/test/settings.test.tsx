import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { getSettings, updateSettings } from '../data/settings';
import { createBackup, parseBackup } from '../data/backup';
import { formatHijriDate } from '../lib/dates';

describe('Settings', () => {
  it('applies the Hijri date adjustment on the dashboard', async () => {
    await updateSettings({ hijriOffset: 1 });
    renderApp('/');
    expect(await screen.findByText(formatHijriDate(new Date(), 'fr', 1))).toBeInTheDocument();
  });

  it('lets the user choose the quick access sections, eight at most', async () => {
    const user = userEvent.setup();
    renderApp('/parametres');
    const group = (await screen.findByRole('heading', { name: 'Accès rapides' })).closest('section')!;
    // Default: 8 chosen, so the others are disabled.
    expect(await within(group).findByRole('checkbox', { name: 'Apprendre l’arabe' })).toBeDisabled();
    await user.click(within(group).getByRole('checkbox', { name: 'Coran' }));
    await waitFor(async () => expect((await getSettings()).quickAccess).not.toContain('quran'));
    await user.click(within(group).getByRole('checkbox', { name: 'Apprendre l’arabe' }));
    await waitFor(async () => expect((await getSettings()).quickAccess).toContain('arabic'));
  });

  it('shows the chosen quick access on the dashboard', async () => {
    await updateSettings({ quickAccess: ['arabic', 'review'] });
    renderApp('/');
    const section = (await screen.findByRole('heading', { name: 'Accès rapides' })).closest('section')!;
    await waitFor(() => expect(within(section).getAllByRole('listitem')).toHaveLength(2));
    expect(within(section).getByRole('link', { name: /Apprendre l’arabe/ })).toBeInTheDocument();
  });

  it('checks the new settings in backups', async () => {
    await updateSettings({ hijriOffset: -1, quickAccess: ['quran'] });
    const backup = JSON.parse(JSON.stringify(await createBackup()));
    expect((await parseBackup(JSON.stringify(backup))).tables.settings[0]).toMatchObject({ hijriOffset: -1 });
    backup.checksum = null;
    backup.tables.settings[0].quickAccess = ['quran', 'unknown'];
    await expect(parseBackup(JSON.stringify(backup))).rejects.toThrow(/invalidStructure/);
  });
});
