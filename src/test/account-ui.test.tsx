import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';

const fake = vi.hoisted(() => ({
  anon: 'blocked' as 'blocked' | 'readable' | 'writable' | 'unreachable',
  foreign: 0,
  session: { user: { id: 'user-me', email: 'moi@example.com' } } as unknown
}));

vi.mock('../features/account/remote', () => ({
  supabaseFor: () => ({
    auth: {
      getSession: async () => ({ data: { session: fake.session } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: async () => ({ error: null }),
      signOut: async () => ({ error: null })
    }
  }),
  supabaseRemote: () => ({ foreignRowCount: async () => fake.foreign, userId: async () => 'user-me', push: async () => {}, pull: async () => [] }),
  checkAnonymousAccess: async () => fake.anon
}));

const URL = 'https://abcdefghijklmnopqrst.supabase.co';

beforeEach(() => {
  fake.anon = 'blocked';
  fake.foreign = 0;
});

async function configure(user: ReturnType<typeof userEvent.setup>, key: string) {
  await user.type(await screen.findByLabelText('Adresse du projet'), URL);
  await user.type(screen.getByLabelText('Clé publique (publishable / anon)'), key);
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
}

describe('Account and sync screen', () => {
  it('refuses a secret key and accepts the public key', async () => {
    const user = userEvent.setup();
    renderApp('/compte');
    await configure(user, 'sb_secret_abcdefghijklmnop');
    expect(await screen.findByText(/C’est une clé secrète/)).toBeInTheDocument();
    expect(window.localStorage.getItem('zina.supabase.key')).toBeNull();

    await user.clear(screen.getByLabelText('Clé publique (publishable / anon)'));
    await user.type(screen.getByLabelText('Clé publique (publishable / anon)'), 'sb_publishable_abcdefghijklmnop');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText(/Projet enregistré sur cet appareil\s*: abcd…qrst/)).toBeInTheDocument();
  });

  it('keeps sync unavailable until both security checks pass', async () => {
    const user = userEvent.setup();
    renderApp('/compte');
    await configure(user, 'sb_publishable_abcdefghijklmnop');
    expect(await screen.findByText(/Compte connecté/)).toBeInTheDocument();
    const run = screen.getByRole('button', { name: 'Lancer la vérification de Zina' });
    expect(run).toBeDisabled();
    expect(screen.queryByRole('switch', { name: /Synchroniser mes données/ })).not.toBeInTheDocument();

    fake.anon = 'readable';
    await user.click(screen.getByRole('checkbox', { name: /TOUT EST RÉUSSI/ }));
    await user.click(run);
    expect(await screen.findByText(/ÉCHEC\s*: un visiteur non connecté peut lire/)).toBeInTheDocument();
    expect(screen.getByText(/La synchronisation reste désactivée/)).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /Synchroniser mes données/ })).not.toBeInTheDocument();

    fake.anon = 'unreachable';
    await user.click(run);
    expect(await screen.findByText(/vérification impossible/)).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /Synchroniser mes données/ })).not.toBeInTheDocument();

    fake.anon = 'blocked';
    fake.foreign = 2;
    await user.click(run);
    expect(await screen.findByText(/ÉCHEC\s*: 2 lignes d’autres comptes sont visibles/)).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /Synchroniser mes données/ })).not.toBeInTheDocument();

    fake.foreign = 0;
    await user.click(run);
    expect(await screen.findByRole('switch', { name: /Synchroniser mes données/ })).not.toBeChecked();
    expect(window.localStorage.getItem('zina.sync.enabled')).toBeNull();
  });

  it('requires the confirmation of the Supabase test before Zina’s own check', async () => {
    const user = userEvent.setup();
    renderApp('/compte');
    await configure(user, 'sb_publishable_abcdefghijklmnop');
    await screen.findByText(/Compte connecté/);
    await user.click(screen.getByRole('checkbox', { name: /TOUT EST RÉUSSI/ }));
    await user.click(screen.getByRole('checkbox', { name: /TOUT EST RÉUSSI/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Lancer la vérification de Zina' })).toBeDisabled());
  });
});
