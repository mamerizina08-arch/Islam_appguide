import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { addGoal, carryOver, deleteGoal, listGoals, listPastWeeks, updateGoal } from '../features/goals/store';
import { addDays, todayIso, weekStart } from '../lib/days';
import { updateSettings } from '../data/settings';
import { createBackup, parseBackup } from '../data/backup';

describe('weeks', () => {
  it('finds the first day of the week for Monday, Sunday or Saturday starts', () => {
    // 2026-12-03 is a Thursday.
    expect(weekStart('2026-12-03', 1)).toBe('2026-11-30');
    expect(weekStart('2026-12-03', 0)).toBe('2026-11-29');
    expect(weekStart('2026-12-03', 6)).toBe('2026-11-28');
    expect(weekStart('2026-11-30', 1)).toBe('2026-11-30');
  });
});

describe('goal storage', () => {
  it('adds, ticks, renames and deletes goals within a week', async () => {
    const week = '2026-11-30';
    const a = await addGoal(week, '  Lire une sourate  ');
    await addGoal(week, 'Apprendre une invocation');
    expect((await listGoals(week)).map((g) => g.title)).toEqual(['Lire une sourate', 'Apprendre une invocation']);
    await updateGoal(a.id, { done: true, title: 'Lire la sourate Al-Mulk' });
    expect((await listGoals(week))[0]).toMatchObject({ done: true, title: 'Lire la sourate Al-Mulk' });
    await deleteGoal(a.id);
    expect(await listGoals(week)).toHaveLength(1);
    expect(await listGoals('2026-12-07')).toEqual([]);
  });

  it('keeps past weeks in the history and carries a goal over only once', async () => {
    const past = await addGoal('2026-11-23', 'Étudier une histoire');
    await addGoal('2026-11-23', 'Fait');
    const history = await listPastWeeks('2026-11-30');
    expect(history).toHaveLength(1);
    await carryOver(past, '2026-11-30');
    await carryOver(past, '2026-11-30');
    const current = await listGoals('2026-11-30');
    expect(current).toHaveLength(1);
    expect(current[0]).toMatchObject({ title: 'Étudier une histoire', carriedFrom: past.id, done: false });
    expect((await listGoals('2026-11-23')).find((g) => g.id === past.id)).toBeDefined();
  });

  it('is included in backups and checked on import', async () => {
    await addGoal('2026-11-30', 'Objectif');
    const backup = JSON.parse(JSON.stringify(await createBackup()));
    expect((await parseBackup(JSON.stringify(backup))).tables.goals).toHaveLength(1);
    backup.checksum = null;
    backup.tables.goals[0].title = '';
    await expect(parseBackup(JSON.stringify(backup))).rejects.toThrow(/invalidStructure/);
  });
});

describe('Weekly goals screens', () => {
  it('adds, edits and deletes a goal on the goals page', async () => {
    const user = userEvent.setup();
    renderApp('/objectifs');
    expect(await screen.findByText('Aucun objectif cette semaine')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Nouvel objectif'), 'Lire une sourate');
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));
    const checkbox = await screen.findByRole('checkbox', { name: 'Lire une sourate' });
    await user.click(checkbox);
    expect(await screen.findByText('1 / 1 accompli')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Modifier « Lire une sourate »' }));
    const edit = screen.getByLabelText('Modifier l’objectif');
    await user.clear(edit);
    await user.type(edit, 'Lire Al-Kahf{Enter}');
    expect(await screen.findByRole('checkbox', { name: 'Lire Al-Kahf' })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Supprimer « Lire Al-Kahf »' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Supprimer' }));
    expect(await screen.findByText('Aucun objectif cette semaine')).toBeInTheDocument();
  });

  it('shows the current week’s goals on the dashboard and saves ticks', async () => {
    const week = weekStart(todayIso(), 1);
    await addGoal(week, 'Réviser les noms d’Allah');
    const user = userEvent.setup();
    renderApp('/');
    const goal = await screen.findByRole('checkbox', { name: 'Réviser les noms d’Allah' });
    await user.click(goal);
    await waitFor(async () => expect((await listGoals(week))[0]?.done).toBe(true));
    expect(await screen.findByText('1 / 1 accompli')).toBeInTheDocument();
  });

  it('offers to carry an unfinished goal from a previous week', async () => {
    const week = weekStart(todayIso(), 1);
    await addGoal(addDays(week, -7), 'Objectif de la semaine dernière');
    const user = userEvent.setup();
    renderApp('/objectifs');
    await user.click(await screen.findByRole('button', { name: 'Reporter à cette semaine' }));
    expect(await screen.findByRole('checkbox', { name: /Objectif de la semaine dernière/ })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Reporté' })).toBeDisabled();
  });

  it('follows the chosen first day of the week', async () => {
    await updateSettings({ weekStartsOn: 0 });
    const sundayWeek = weekStart(todayIso(), 0);
    await addGoal(sundayWeek, 'Semaine du dimanche');
    renderApp('/objectifs');
    expect(await screen.findByRole('checkbox', { name: 'Semaine du dimanche' })).toBeInTheDocument();
  });
});
