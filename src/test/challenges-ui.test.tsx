import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { createChallenge, loadChallengeViews } from '../features/challenges/store';
import { todayIso, addDays } from '../lib/days';

const base = { description: '', endDate: null, frequency: 'daily' as const, timesPerWeek: 3, target: null, reminder: { enabled: false, time: '08:00' } };

describe('My challenges', () => {
  it('creates a challenge, then marks it done today', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/defis');
    expect(await screen.findByText('Aucun défi pour l’instant')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Nouveau défi' }));

    await user.click(await screen.findByRole('button', { name: 'Créer le défi' }));
    expect(await screen.findByText('Donne un titre à ton défi.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Titre'), 'Adhkar du matin');
    await user.click(screen.getByRole('button', { name: '7 jours' }));
    await user.click(screen.getByRole('button', { name: 'Créer le défi' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Adhkar du matin' })).toBeInTheDocument();
    expect(router.state.location.pathname).toMatch(/^\/defis\/[0-9a-f-]+$/);
    expect(screen.getByText('0 / 7 j')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Marquer comme fait aujourd’hui' }));
    expect(await screen.findByText('1 / 7 j')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fait aujourd’hui' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.body.textContent).not.toMatch(/manqu/i);
  });

  it('shows ongoing challenges on the dashboard, two at most, with “see all”', async () => {
    const today = todayIso();
    for (const title of ['Un', 'Deux', 'Trois']) await createChallenge({ ...base, title, startDate: today });
    await createChallenge({ ...base, title: 'Plus tard', startDate: addDays(today, 5) });
    renderApp('/');
    const section = (await screen.findByRole('heading', { name: 'Mes défis en cours' })).closest('section')!;
    await waitFor(() => expect(within(section).getAllByRole('link', { name: /^(Un|Deux|Trois)/ })).toHaveLength(2));
    expect(within(section).getByRole('link', { name: 'Voir tous (3)' })).toHaveAttribute('href', '/defis');
    expect(within(section).queryByText('Plus tard')).not.toBeInTheDocument();
  });

  it('groups challenges by status, upcoming ones apart', async () => {
    const today = todayIso();
    await createChallenge({ ...base, title: 'Maintenant', startDate: today });
    await createChallenge({ ...base, title: 'Bientôt', startDate: addDays(today, 3) });
    renderApp('/defis');
    expect(await screen.findByRole('heading', { name: 'En cours · 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'À venir · 1' })).toBeInTheDocument();
  });

  it('sets a challenge aside after confirmation, and can resume it', async () => {
    const created = await createChallenge({ ...base, title: 'Lecture', startDate: todayIso() });
    const user = userEvent.setup();
    renderApp(`/defis/${created.id}`);
    await user.click(await screen.findByRole('button', { name: 'Mettre de côté' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Mettre de côté' }));
    await waitFor(async () => expect((await loadChallengeViews())[0]?.status).toBe('abandoned'));
    await user.click(await screen.findByRole('button', { name: 'Reprendre' }));
    await waitFor(async () => expect((await loadChallengeViews())[0]?.status).toBe('ongoing'));
  });

  it('deletes a challenge after confirmation', async () => {
    const created = await createChallenge({ ...base, title: 'À supprimer', startDate: todayIso() });
    const user = userEvent.setup();
    const { router } = renderApp(`/defis/${created.id}`);
    await user.click(await screen.findByRole('button', { name: 'Supprimer' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/defis'));
    expect(await loadChallengeViews()).toEqual([]);
  });

  it('edits a challenge', async () => {
    const created = await createChallenge({ ...base, title: 'Ancien titre', startDate: todayIso() });
    const user = userEvent.setup();
    renderApp(`/defis/${created.id}/modifier`);
    const title = await screen.findByLabelText('Titre');
    await user.clear(title);
    await user.type(title, 'Nouveau titre');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Nouveau titre' })).toBeInTheDocument();
  });
});
