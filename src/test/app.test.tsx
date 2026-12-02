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

  it('shows the verse of the day from Tanzil with its reference and credits', async () => {
    renderApp('/');
    expect(await screen.findByText(/Texte coranique\s*: Tanzil Project/)).toBeInTheDocument();
    expect(screen.getByText(/Traduction de Rachid Maach/)).toBeInTheDocument();
    expect(await screen.findByText(/Degré|Authentique|Bon/)).toBeInTheDocument();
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
  it('filters sections on the Rubriques page, ignoring accents', async () => {
    const user = userEvent.setup();
    renderApp('/rubriques');
    await user.type(await screen.findByLabelText('Rechercher une rubrique'), 'propheTes');
    const main = screen.getByRole('main');
    expect(within(main).getByRole('link', { name: /Histoires des prophètes/ })).toBeInTheDocument();
    expect(within(main).queryByRole('link', { name: /^Coran$/ })).not.toBeInTheDocument();
  });

  it('shows an honest placeholder for sections not built yet', async () => {
    renderApp('/prophetes');
    expect(await screen.findByRole('heading', { level: 1, name: 'Histoires des prophètes' })).toBeInTheDocument();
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
