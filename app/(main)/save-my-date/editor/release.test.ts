import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
    notFound: () => {
        throw new Error('NEXT_NOT_FOUND');
    },
}));
vi.mock('./PageClient', () => ({ default: () => null }));
vi.mock('./[draftId]/PageClient', () => ({ default: () => null }));

import DraftPage from './[draftId]/page';
import StartPage from './page';

beforeEach(() => {
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', '');
});

afterEach(() => {
    vi.unstubAllEnvs();
});

// The invitation sells on the event's own page; the standalone editor stays hidden.
describe('the standalone editor on the production site', () => {
    it('404s when starting from a theme', async () => {
        await expect(StartPage({ searchParams: Promise.resolve({ theme: 'olive' }) })).rejects.toThrow('NEXT_NOT_FOUND');
    });

    it('404s on a saved draft', async () => {
        await expect(DraftPage({ params: Promise.resolve({ draftId: 'draft-1' }) })).rejects.toThrow('NEXT_NOT_FOUND');
    });
});
