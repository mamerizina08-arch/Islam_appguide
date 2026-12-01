import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { createCounter, deleteCounter, getDhikrCount, history, listCounters, setDhikrCount, updateCounter } from '../features/dhikr/store';
import { addDays, todayIso } from '../lib/days';
import { createBackup, parseBackup } from '../data/backup';
import { db } from '../data/db';

describe('dhikr storage', () => {
  it('creates counters, stores daily counts and a 7-day history', async () => {
    const counter = await createCounter('  Ma formule  ', 33);
    expect(counter).toMatchObject({ label: 'Ma formule', target: 33 });
    await setDhikrCount(counter.id, '2026-12-01', 10);
    await setDhikrCount(counter.id, '2026-12-03', 5);
    expect(await getDhikrCount(counter.id, '2026-12-01')).toBe(10);
    const week = await history(counter.id, 7, '2026-12-03');
    expect(week.map((d) => d.count)).toEqual([0, 0, 0, 0, 10, 0, 5]);
    expect((await listCounters('2026-12-03'))[0]?.today).toBe(5);
  });

  it('edits and deletes a counter with its history', async () => {
    const counter = await createCounter('A', null);
    await updateCounter(counter.id, { label: 'B', target: 100 });
    expect((await listCounters())[0]?.counter).toMatchObject({ label: 'B', target: 100 });
    await setDhikrCount(counter.id, todayIso(), 3);
    await deleteCounter(counter.id);
    expect(await listCounters()).toEqual([]);
    expect((await db.dhikrLogs.toArray()).every((log) => log.deletedAt)).toBe(true);
  });

  it('is saved in backups and checked on import', async () => {
    const counter = await createCounter('A', null);
    await setDhikrCount(counter.id, '2026-12-01', 7);
    const backup = JSON.parse(JSON.stringify(await createBackup()));
    expect((await parseBackup(JSON.stringify(backup))).tables.dhikrLogs[0]).toMatchObject({ count: 7 });
    backup.checksum = null;
    backup.tables.dhikrLogs[0].count = -4;
    await expect(parseBackup(JSON.stringify(backup))).rejects.toThrow(/invalidStructure/);
  });
});

describe('Dhikr screens', () => {
  it('says honestly that the reported formulas come in step 4', async () => {
    renderApp('/dhikr');
    expect(await screen.findByText(/seront ajoutées à l’étape 4/)).toBeInTheDocument();
  });

  it('creates a counter and counts quickly without losing a tap', async () => {
    const user = userEvent.setup();
    renderApp('/dhikr');
    await user.type(await screen.findByLabelText('Nom du compteur'), 'Ma formule');
    await user.type(screen.getByLabelText(/Objectif quotidien/), '5');
    await user.click(screen.getByRole('button', { name: 'Créer le compteur' }));
    await user.click(await screen.findByRole('link', { name: /Ma formule/ }));

    const tap = await screen.findByRole('button', { name: /^Compter/ });
    for (let i = 0; i < 12; i += 1) await user.click(tap);
    expect(tap).toHaveAccessibleName('Compter. Total d’aujourd’hui : 12');
    expect(screen.getByText('Objectif du jour atteint.')).toBeInTheDocument();
    const [view] = await listCounters();
    await waitFor(async () => expect(await getDhikrCount(view!.counter.id, todayIso())).toBe(12));

    await user.click(screen.getByRole('button', { name: '−1' }));
    await waitFor(async () => expect(await getDhikrCount(view!.counter.id, todayIso())).toBe(11));
  });

  it('resets today after confirmation, without touching previous days', async () => {
    const counter = await createCounter('Compteur', null);
    await setDhikrCount(counter.id, todayIso(), 20);
    await setDhikrCount(counter.id, addDays(todayIso(), -1), 9);
    const user = userEvent.setup();
    renderApp(`/dhikr/${counter.id}`);
    await screen.findByRole('button', { name: 'Compter. Total d’aujourd’hui : 20' });
    await user.click(screen.getByRole('button', { name: 'Remettre à zéro' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Remettre à zéro' }));
    await waitFor(async () => expect(await getDhikrCount(counter.id, todayIso())).toBe(0));
    expect(await getDhikrCount(counter.id, addDays(todayIso(), -1))).toBe(9);
    expect(screen.getByRole('img', { name: '7 derniers jours : 9 au total, sur 1 jour' })).toBeInTheDocument();
  });
});
