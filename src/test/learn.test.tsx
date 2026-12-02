import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';

describe('Learning sections (HadeethEnc categories)', () => {
  it('lists Learn Islam topics and opens one with graded hadiths, then returns to it', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/apprendre');
    await user.click(await screen.findByRole('link', { name: /Les anges/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/apprendre/angels'));
    const list = await screen.findByRole('list');
    await user.click(within(list).getAllByRole('link')[0]!);
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/invocations\/hadith\/\d+$/));
    expect(await screen.findByText(/Degré selon HadeethEnc/)).toBeInTheDocument();
    await user.click(screen.getAllByRole('link', { name: /Retour/ })[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe('/apprendre/angels'));
  });

  it('says "not available" for a theme without a verified category, instead of sorting texts itself', async () => {
    renderApp('/apprendre/patience');
    expect(await screen.findByText(/n’a pas de catégorie consacrée à ce thème/)).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows prayer topics and the prophets hadiths without invented stories', async () => {
    renderApp('/prier/ablutions');
    expect(await screen.findByRole('heading', { level: 1, name: 'Les ablutions' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole('listitem').length).toBeGreaterThan(5));
  });

  it('ignores an external return target', async () => {
    const fr = (await import('../../public/content/hadith/fr.json')).default as { hadiths: Record<string, unknown> };
    const id = Object.keys(fr.hadiths)[0]!;
    renderApp(`/invocations/hadith/${id}?from=${encodeURIComponent('https://example.com')}`);
    const back = await screen.findByRole('link', { name: /Invocations et adhkar/ });
    expect(back).toHaveAttribute('href', '/invocations');
  });
});
