import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderApp } from './renderApp';
import { computeReview } from '../features/review/review';
import { setPrayerDone } from '../data/prayerLogs';
import { createCounter, setDhikrCount } from '../features/dhikr/store';
import { addGoal, updateGoal } from '../features/goals/store';
import { saveEntry } from '../features/myspace/store';
import { createChallenge, setChallengeCount } from '../features/challenges/store';
import { todayIso, weekStart } from '../lib/days';

describe('weekly review', () => {
  it('adds up only what was done during the week', async () => {
    const week = '2026-11-30';
    await setPrayerDone('2026-11-30', 'fajr', true);
    await setPrayerDone('2026-11-30', 'isha', true);
    await setPrayerDone('2026-12-02', 'dhuhr', true);
    await setPrayerDone('2026-12-08', 'dhuhr', true); // next week: not counted
    const counter = await createCounter('A', null);
    await setDhikrCount(counter.id, '2026-12-01', 33);
    const goal = await addGoal(week, 'Objectif');
    await updateGoal(goal.id, { done: true });
    await addGoal(week, 'Pas encore');
    await saveEntry(null, { kind: 'gratitude', title: '', body: 'Merci', entryDate: '2026-12-03' });
    const challenge = await createChallenge({ title: 'Lecture', description: '', startDate: '2026-11-01', endDate: null, frequency: 'daily', timesPerWeek: 3, target: null, reminder: { enabled: false, time: '08:00' } });
    await setChallengeCount(challenge.id, '2026-12-01', 1);

    const review = await computeReview(week);
    expect(review.prayers).toEqual({ total: 3, days: 2 });
    expect(review.dhikr).toEqual({ total: 33, days: 1 });
    expect(review.goals).toEqual({ done: 1, total: 2 });
    expect(review.writings.total).toBe(1);
    expect(review.challenges).toEqual({ checkIns: 1, titles: ['Lecture'] });
    expect(review.hasActivity).toBe(true);
  });

  it('shows a gentle message for a quiet week, never a reproach', async () => {
    renderApp('/bilan');
    expect(await screen.findByText('Une nouvelle page s’ouvre, à ton rythme. Rien ne presse.')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/manqu|échou|retard/i);
  });

  it('shows the week’s accomplishments', async () => {
    const week = weekStart(todayIso(), 1);
    await setPrayerDone(todayIso(), 'asr', true);
    await addGoal(week, 'Fait').then((goal) => updateGoal(goal.id, { done: true }));
    renderApp('/bilan');
    expect(await screen.findByText('Chaque pas compte. Voici ce que tu as accompli cette semaine.')).toBeInTheDocument();
    expect(screen.getByText('prière cochée')).toBeInTheDocument();
    expect(screen.getByText('objectif de la semaine accompli')).toBeInTheDocument();
  });
});
