import { describe, expect, it } from 'vitest';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n, { setLanguage } from '../i18n';
import { renderApp } from './renderApp';

describe('Dashboard', () => {
  it('shows the validated sections', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: /Assalamou alaykoum/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Prochaine prière' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Inspiration du jour' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mes défis en cours' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ma semaine' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Accès rapides' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Reprendre là où j’en étais' })).toBeInTheDocument();
  });

  it('shows only the first two challenges with a "see all" link', async () => {
    renderApp('/');
    const section = (await screen.findByRole('heading', { name: 'Mes défis en cours' })).closest('section')!;
    expect(within(section).getAllByRole('progressbar')).toHaveLength(2);
    expect(within(section).getByRole('link', { name: 'Voir tous (3)' })).toHaveAttribute('href', '/defis');
  });

  it('never shows invented religious text: verse and reminder are reserved placeholders', async () => {
    renderApp('/');
    expect(await screen.findByText(/Emplacement réservé : texte arabe \(Tanzil\)/)).toBeInTheDocument();
    expect(screen.getByText(/Emplacement réservé : rappel tiré d’une source vérifiée/)).toBeInTheDocument();
  });

  it('lets the user tick a prayer and a weekly goal', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const asr = await screen.findByRole('button', { name: /^Asr à/ });
    expect(asr).toHaveAttribute('aria-pressed', 'false');
    await user.click(asr);
    expect(asr).toHaveAttribute('aria-pressed', 'true');

    const goal = screen.getByRole('checkbox', { name: 'Apprendre une invocation' });
    await user.click(goal);
    expect(goal).toBeChecked();
    expect(screen.getByText('2 / 3 accompli')).toBeInTheDocument();
  });

  it('greets by first name once it is set in the settings', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/parametres');
    await user.type(await screen.findByLabelText('Prénom'), 'Amina');
    await act(() => router.navigate('/'));
    expect(await screen.findByRole('heading', { level: 1, name: /Assalamou alaykoum,\s*Amina/ })).toBeInTheDocument();
  });
});

describe('Navigation', () => {
  it('opens a challenge detail page from its card', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.click(await screen.findByRole('link', { name: /Lire le Coran chaque jour/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Lire le Coran chaque jour' })).toBeInTheDocument();
  });

  it('filters sections on the Rubriques page, ignoring accents', async () => {
    const user = userEvent.setup();
    renderApp('/rubriques');
    await user.type(await screen.findByLabelText('Rechercher une rubrique'), 'propheTes');
    const main = screen.getByRole('main');
    expect(within(main).getByRole('link', { name: /Histoires des prophètes/ })).toBeInTheDocument();
    expect(within(main).queryByRole('link', { name: /^Coran$/ })).not.toBeInTheDocument();
  });

  it('shows an honest placeholder for sections not built yet', async () => {
    renderApp('/coran');
    expect(await screen.findByRole('heading', { level: 1, name: 'Coran' })).toBeInTheDocument();
    expect(screen.getByText(/sera construite à l’étape 3/)).toBeInTheDocument();
  });
});

describe('Languages', () => {
  it('switches to Arabic with right-to-left direction, and back', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    await act(async () => setLanguage('ar'));
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(await screen.findByRole('heading', { level: 1, name: /السلام عليكم/ })).toBeInTheDocument();
    await act(async () => setLanguage('fr'));
    expect(document.documentElement.dir).toBe('ltr');
    expect(i18n.language).toBe('fr');
  });
});
