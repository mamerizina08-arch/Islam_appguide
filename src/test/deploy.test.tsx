import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkDeploymentSession } from '../features/deploy/SessionNotice';

afterEach(() => vi.restoreAllMocks());

describe('Personal deployment session check', () => {
  it('detects an expired session only from the protection endpoint', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"signedIn":false}', { status: 401, headers: { 'Content-Type': 'application/json' } }));
    expect(await checkDeploymentSession()).toBe('expired');
  });

  it('shows nothing when there is no protection (index.html answer) or no network', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<!doctype html>', { headers: { 'Content-Type': 'text/html' } }));
    expect(await checkDeploymentSession()).toBe('none');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    expect(await checkDeploymentSession()).toBe('none');
  });
});
