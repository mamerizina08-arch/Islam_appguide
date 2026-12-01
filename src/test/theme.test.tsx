import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './renderApp';
import { applyTheme, getThemePreference, setThemePreference } from '../lib/theme';


/** Custom properties declared in a CSS block. */
const tokens = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');

const declared = (block: string) => new Set(Array.from(block.matchAll(/(--[a-z0-9-]+)\s*:/g), (m) => m[1]!));

describe('dark theme tokens', () => {
  const light = tokens.slice(tokens.indexOf(':root {'), tokens.indexOf('@media (prefers-reduced-motion'));
  const mediaBlock = tokens.slice(tokens.indexOf("@media (prefers-color-scheme: dark)"), tokens.indexOf(":root[data-theme='dark']"));
  const manualBlock = tokens.slice(tokens.indexOf(":root[data-theme='dark']"));
  const darkMedia = declared(mediaBlock);
  const darkManual = declared(manualBlock.slice(0, manualBlock.indexOf('}') + 1));

  it('redefines every colour of the light theme', () => {
    const lightColors = [...declared(light.slice(0, light.indexOf('@media')))].filter((name) => name.startsWith('--color-'));
    expect(lightColors.length).toBeGreaterThan(15);
    for (const name of lightColors) {
      expect(darkMedia.has(name), `automatic dark mode is missing ${name}`).toBe(true);
      expect(darkManual.has(name), `manual dark mode is missing ${name}`).toBe(true);
    }
  });

  it('keeps the automatic and the manual dark palettes identical', () => {
    const values = (block: string) => Array.from(block.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g), (m) => `${m[1]}=${m[2]!.trim()}`).sort();
    expect(values(mediaBlock)).toEqual(values(manualBlock.slice(0, manualBlock.indexOf('}') + 1)));
  });
});

describe('appearance preference', () => {
  it('defaults to automatic and applies a manual choice on <html>', () => {
    expect(getThemePreference()).toBe('auto');
    setThemePreference('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(getThemePreference()).toBe('dark');
    setThemePreference('auto');
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(window.localStorage.getItem('zina.theme')).toBeNull();
  });

  it('can be chosen in the settings', async () => {
    const user = userEvent.setup();
    renderApp('/parametres');
    await user.click(await screen.findByRole('button', { name: 'Sombre' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Sombre' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Automatique' }));
    expect(document.documentElement.dataset.theme).toBeUndefined();
    applyTheme('auto');
  });
});
