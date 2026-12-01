import { describe, expect, it, vi, beforeEach } from 'vitest';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { createBackup } from '../data/backup';
import { getSettings, updateSettings } from '../data/settings';

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:zina');
  URL.revokeObjectURL = vi.fn();
});

const fileFrom = (text: string) => new File([text], 'zina-sauvegarde.json', { type: 'application/json' });

describe('Settings › My data', () => {
  it('exports a backup file', async () => {
    const user = userEvent.setup();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderApp('/parametres');
    await user.click(await screen.findByRole('button', { name: 'Exporter mes données' }));
    expect(await screen.findByText(/Sauvegarde créée : zina-sauvegarde-\d{4}-\d{2}-\d{2}\.json/)).toBeInTheDocument();
    expect(click).toHaveBeenCalledOnce();
    expect(screen.getByText(/Dernière sauvegarde exportée/)).toBeInTheDocument();
    click.mockRestore();
  });

  it('imports a backup after showing what it contains', async () => {
    await updateSettings({ firstName: 'Amina' });
    const text = JSON.stringify(await createBackup());
    await updateSettings({ firstName: 'Autre' });

    const user = userEvent.setup();
    renderApp('/parametres');
    await user.upload(await screen.findByTestId('backup-file-input'), fileFrom(text));

    const dialog = await screen.findByRole('dialog', { name: 'Importer cette sauvegarde ?' });
    expect(within(dialog).getByText('Réglages')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('radio', { name: /Remplacer/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Importer' }));

    expect(await screen.findByText(/Importation réussie/)).toBeInTheDocument();
    expect((await getSettings()).firstName).toBe('Amina');
    expect(await screen.findByRole('button', { name: 'Annuler la dernière importation' })).toBeInTheDocument();
  });

  it('explains clearly when a file is refused, and changes nothing', async () => {
    await updateSettings({ firstName: 'Amina' });
    const user = userEvent.setup();
    renderApp('/parametres');
    await user.upload(await screen.findByTestId('backup-file-input'), fileFrom('{"hello":"world"}'));
    expect(await screen.findByText('Ce fichier n’est pas une sauvegarde Zina. Rien n’a été modifié.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect((await getSettings()).firstName).toBe('Amina');
  });

  it('asks for an explicit confirmation before deleting everything', async () => {
    await updateSettings({ firstName: 'Amina' });
    const user = userEvent.setup();
    renderApp('/parametres');
    await user.click(await screen.findByRole('button', { name: 'Supprimer toutes mes données' }));
    const dialog = await screen.findByRole('dialog', { name: 'Supprimer toutes tes données ?' });
    const confirm = within(dialog).getByRole('button', { name: 'Supprimer définitivement' });
    expect(confirm).toBeDisabled();

    await user.click(within(dialog).getByRole('checkbox', { name: /Je comprends/ }));
    await user.click(confirm);
    expect(await screen.findByText('Toutes tes données ont été supprimées de cet appareil.')).toBeInTheDocument();
    await waitFor(async () => expect((await getSettings()).firstName).toBe(''));
  });

  it('closes a dialog with the Escape key without changing anything', async () => {
    const user = userEvent.setup();
    renderApp('/parametres');
    await user.click(await screen.findByRole('button', { name: 'Supprimer toutes mes données' }));
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Settings › first name field', () => {
  it('reflects a deletion of all data right away, even after typing', async () => {
    const user = userEvent.setup();
    renderApp('/parametres');
    const field = await screen.findByLabelText('Prénom');
    await user.type(field, 'Amina');
    await waitFor(async () => expect((await getSettings()).firstName).toBe('Amina'));
    await user.click(screen.getByRole('button', { name: 'Supprimer toutes mes données' }));
    await user.click(screen.getByRole('checkbox', { name: /Je comprends/ }));
    await user.click(screen.getByRole('button', { name: 'Supprimer définitivement' }));
    await waitFor(() => expect(screen.getByLabelText('Prénom')).toHaveValue(''));
  });
});
