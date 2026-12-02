import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { listMarks } from '../features/library/store';
import { updateSettings } from '../data/settings';

describe('Quran reader', () => {
  it('lists the 114 surahs and opens one', async () => {
    const user = userEvent.setup();
    renderApp('/coran');
    const list = await screen.findByRole('list');
    await waitFor(() => expect(within(list).getAllByRole('link')).toHaveLength(114));
    await user.click(within(list).getAllByRole('link')[0]!);
    const fatiha = (await import('../../public/content/quran/uthmani.json')).default.suras[0]![0] as string;
    expect(await screen.findByText(fatiha, { normalizer: (s) => s })).toBeInTheDocument();
    expect(screen.getByText(/Traduction de Rachid Maach.+version 1\.0\.3/)).toBeInTheDocument();
  });

  it('shows a verse sheet that never invents an explanation', async () => {
    renderApp('/coran/2/255');
    expect(await screen.findByRole('heading', { level: 1, name: 'Verset 2:255' })).toBeInTheDocument();
    expect(screen.getAllByText(/Non disponible\s*: aucune source autorisée/)).toHaveLength(5);
    expect(screen.getByText(/Tanzil Project/)).toBeInTheDocument();
  });

  it('saves a favourite and a personal note, shown in My space', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/coran/1/1');
    await user.click(await screen.findByRole('button', { name: 'Ajouter aux favoris' }));
    await user.type(screen.getByLabelText('Ma note personnelle'), 'Pour réfléchir');
    await waitFor(async () => expect((await listMarks('verse')).map((m) => m.ref)).toEqual(['1:1']));
    await waitFor(async () => expect((await listMarks('verseNote'))[0]?.text).toBe('Pour réfléchir'));
    await router.navigate('/mon-espace');
    const favorites = (await screen.findByRole('heading', { name: 'Mes favoris' })).closest('section')!;
    expect(await within(favorites).findByText(/Sourate .+ \(1\), verset 1/)).toBeInTheDocument();
  });

  it('remembers the last verse read and offers to resume', async () => {
    renderApp('/coran/3/7');
    await screen.findByRole('heading', { level: 1, name: 'Verset 3:7' });
    await waitFor(async () => expect((await listMarks('history'))[0]?.ref).toBe('quran:3:7'));
  });

  it('searches the chosen translation', async () => {
    const user = userEvent.setup();
    renderApp('/coran');
    await user.type(await screen.findByLabelText('Rechercher dans le Coran'), 'Tout Miséricordieux');
    expect(await screen.findByText(/versets? trouvés?/)).toBeInTheDocument();
  });

  it('can show the Arabic text only', async () => {
    await updateSettings({ quranTranslation: 'none' });
    renderApp('/coran/112');
    await screen.findByText(/Tanzil Project/);
    expect(screen.queryByText(/Rachid Maach/)).not.toBeInTheDocument();
  });
});

describe('Invocations library (HadeethEnc)', () => {
  it('opens a hadith with its grade, source and link', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/invocations');
    await user.click(await screen.findByRole('link', { name: /Les invocations du matin et du soir/ }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/categorie/));
    const list = await screen.findByRole('list');
    await user.click(within(list).getAllByRole('link')[0]!);
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/invocations\/hadith\/\d+$/));
    expect(await screen.findByText(/Degré selon HadeethEnc/)).toBeInTheDocument();
    expect(screen.getByText(/Rapporté dans/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voir ce hadith sur HadeethEnc' })).toHaveAttribute('href', expect.stringMatching(/^https:\/\/hadeethenc\.com\/(fr|ar)\/browse\/hadith\/\d+$/));
    expect(screen.getByText(/Translittération\s*: non disponible/)).toBeInTheDocument();
  });

  it('shows the Arabic original, never a home-made translation, when HadeethEnc has no French version', async () => {
    const fr = (await import('../../public/content/hadith/fr.json')).default as { hadiths: Record<string, unknown> };
    const ar = (await import('../../public/content/hadith/ar.json')).default as { hadiths: Record<string, unknown> };
    const missing = Object.keys(ar.hadiths).find((id) => !fr.hadiths[id])!;
    renderApp(`/invocations/hadith/${missing}`);
    expect(await screen.findByText(/n’est pas encore traduit par HadeethEnc/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Traduction (HadeethEnc)' })).not.toBeInTheDocument();
  });
});
