import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { ALPHABET, formOf } from '../features/arabic/alphabet';

describe('Arabic alphabet', () => {
  it('has the 28 letters, in order, each a single Arabic letter', () => {
    expect(ALPHABET).toHaveLength(28);
    expect(ALPHABET.map((l) => l.char).join('')).toBe('ابتثجحخدذرزسشصضطظعغفقكلمنهوي');
    expect(ALPHABET.filter((l) => !l.joinsLeft).map((l) => l.char).join('')).toBe('ادذرزو');
  });

  it('builds positional forms with zero-width joiners only', () => {
    const ba = ALPHABET[1]!;
    expect(formOf(ba, 'initial')).toBe('ب‍');
    expect(formOf(ba, 'medial')).toBe('‍ب‍');
    expect(formOf(ba, 'final')).toBe('‍ب');
    const dal = ALPHABET[7]!;
    expect(formOf(dal, 'initial')).toBe('د');
    expect(formOf(dal, 'medial')).toBe('‍د');
  });

  it('opens a letter with its four forms and moves to the next one', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/arabe');
    const list = (await screen.findAllByRole('list'))[0]!;
    expect(within(list).getAllByRole('link')).toHaveLength(28);
    await user.click(within(list).getByRole('link', { name: 'jīm' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/arabe/lettre/jim'));
    expect(screen.getByRole('heading', { level: 1, name: 'jīm' })).toBeInTheDocument();
    for (const label of ['Isolée', 'Début', 'Milieu', 'Fin']) expect(screen.getByText(label)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'ḥā’ →' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/arabe/lettre/ha'));
  });

  it('does not offer listening when the device has no Arabic voice', async () => {
    renderApp('/arabe/lettre/ba');
    expect(await screen.findByText(/Aucune voix arabe/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Écouter son nom' })).not.toBeInTheDocument();
  });
});
