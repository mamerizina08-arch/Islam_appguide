import { describe, expect, it } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { listEntries, saveEntry } from '../features/myspace/store';
import { createBackup, parseBackup } from '../data/backup';

describe('My space storage', () => {
  it('saves, searches (ignoring accents) and filters writings', async () => {
    await saveEntry(null, { kind: 'gratitude', title: 'Merci', body: 'Pour la journée ensoleillée', entryDate: '2026-12-01' });
    await saveEntry(null, { kind: 'journal', title: '', body: 'Réflexion du soir', entryDate: '2026-12-02' });
    expect((await listEntries('all', '')).map((e) => e.entryDate)).toEqual(['2026-12-02', '2026-12-01']);
    expect(await listEntries('gratitude', '')).toHaveLength(1);
    expect((await listEntries('all', 'ensoleillee'))[0]?.title).toBe('Merci');
  });

  it('is included in backups and checked on import', async () => {
    await saveEntry(null, { kind: 'dua', title: '', body: 'Ma doua', entryDate: '2026-12-01' });
    const backup = JSON.parse(JSON.stringify(await createBackup()));
    expect((await parseBackup(JSON.stringify(backup))).tables.journal[0]).toMatchObject({ kind: 'dua' });
    backup.checksum = null;
    backup.tables.journal[0].kind = 'hadith';
    await expect(parseBackup(JSON.stringify(backup))).rejects.toThrow(/invalidStructure/);
  });
});

describe('My space screens', () => {
  it('saves a new writing automatically, without any button', async () => {
    const user = userEvent.setup();
    renderApp('/mon-espace/nouveau?type=journal');
    await user.type(await screen.findByLabelText('Texte'), 'Une pensée libre');
    await waitFor(async () => expect((await listEntries('all', ''))[0]?.body).toBe('Une pensée libre'), { timeout: 3000 });
    expect(await screen.findByText('Enregistré')).toBeInTheDocument();
  });

  it('does not create an empty writing', async () => {
    const { router } = renderApp('/mon-espace/nouveau');
    await screen.findByLabelText('Texte');
    await act(() => router.navigate('/mon-espace'));
    await new Promise((resolve) => setTimeout(resolve, 800));
    expect(await listEntries('all', '')).toEqual([]);
  });

  it('saves immediately when leaving the page', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/mon-espace/nouveau?type=note');
    await user.type(await screen.findByLabelText('Texte'), 'Vite');
    await act(() => router.navigate('/mon-espace'));
    await waitFor(async () => expect((await listEntries('note', ''))[0]?.body).toBe('Vite'));
  });

  it('marks personal duas as personal, apart from sourced content', async () => {
    renderApp('/mon-espace/nouveau?type=dua');
    expect(await screen.findByText('Personnel — formulée par toi')).toBeInTheDocument();
    expect(screen.getByText(/restent séparées des invocations rapportées/)).toBeInTheDocument();
  });

  it('lists, filters and deletes writings', async () => {
    await saveEntry(null, { kind: 'gratitude', title: 'Gratitude du jour', body: 'Merci', entryDate: '2026-12-01' });
    const intention = await saveEntry(null, { kind: 'intention', title: 'Mon intention', body: '', entryDate: '2026-12-01' });
    const user = userEvent.setup();
    renderApp('/mon-espace');
    expect(await screen.findByText('Gratitude du jour')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Intentions' }));
    await waitFor(() => expect(screen.queryByText('Gratitude du jour')).not.toBeInTheDocument());
    await user.click(screen.getByRole('link', { name: /Mon intention/ }));
    await user.click(await screen.findByRole('button', { name: 'Supprimer' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Supprimer' }));
    await waitFor(async () => expect((await listEntries('all', '')).map((e) => e.id)).not.toContain(intention));
  });
});
