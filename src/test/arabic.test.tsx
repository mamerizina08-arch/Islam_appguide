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

describe('Arabic vowels', () => {
  it('builds syllables from the data, never typed by hand', async () => {
    const { SIGNS, syllable, CONSONANTS } = await import('../features/arabic/vowels');
    const ba = CONSONANTS.find((l) => l.id === 'ba')!;
    const by = (id: string) => SIGNS.find((s) => s.id === id)!;
    expect(syllable(ba, by('fatha'))).toEqual({ text: 'بَ', translit: 'ba' });
    expect(syllable(ba, by('kasra'))).toEqual({ text: 'بِ', translit: 'bi' });
    expect(syllable(ba, by('damma'))).toEqual({ text: 'بُ', translit: 'bu' });
    expect(syllable(ba, by('sukun'))).toEqual({ text: 'بْ', translit: 'b' });
    expect(syllable(ba, by('shadda'))).toEqual({ text: 'ب\u0651\u064E', translit: 'bba' });
    expect(syllable(ba, by('fathatan'))).toEqual({ text: 'بًا', translit: 'ban' });
    expect(syllable(ba, by('longA'))).toEqual({ text: 'بَا', translit: 'bā' });
    expect(syllable(ba, by('longI'))).toEqual({ text: 'بِي', translit: 'bī' });
    expect(syllable(ba, by('longU'))).toEqual({ text: 'بُو', translit: 'bū' });
    expect(CONSONANTS.some((l) => l.id === 'alif')).toBe(false);
  });

  it('shows the syllable table for the chosen letter and a reading exercise', async () => {
    const user = userEvent.setup();
    renderApp('/arabe/voyelles');
    expect(await screen.findByRole('heading', { level: 1, name: 'Les voyelles et les signes de lecture' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Lettre'), 'mim');
    expect(screen.getByText('mā')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Voir la lecture' }));
    expect(screen.getByRole('button', { name: 'Voir la lecture' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Une autre' }));
    expect(screen.getByRole('button', { name: 'Voir la lecture' })).toBeEnabled();
  });
});
