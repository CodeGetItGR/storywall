import { expect, it, vi } from 'vitest';

import { getLandingThemes } from '@/lib/landingThemes';

const get = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/serverFetch', () => ({ serverPublicCachedGet: get }));

it('asks for the presets as a list with signed links', async () => {
    get.mockResolvedValue([]);
    await getLandingThemes('WEDDING', 'el');
    expect(get.mock.calls[0][2]).toEqual({ signedLinks: true });
});
