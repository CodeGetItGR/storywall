import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
    redirect: (url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`);
    },
    notFound: () => {
        throw new Error('NEXT_NOT_FOUND');
    },
}));
vi.mock('next-intl/server', () => ({ getLocale: async () => 'el', getTranslations: vi.fn() }));
// A draft page without a session or a backend.
vi.mock('@/lib/auth/serverEventContext', () => ({ prefetchAccessToken: async () => null }));
vi.mock('@/lib/invitation/serverUploadedFonts', () => ({ fetchUploadedFonts: async () => [] }));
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

// Nothing starts a draft in the old editor any more; the ones that exist still open.
describe('the standalone editor where designs can be tried', () => {
    beforeEach(() => {
        vi.stubEnv('VERCEL_ENV', 'preview');
    });

    it('sends an old link to the same design in the new editor', async () => {
        await expect(StartPage({ searchParams: Promise.resolve({ theme: 'olive' }) })).rejects.toThrow('NEXT_REDIRECT /try?design=olive&lang=el');
    });

    it('404s without a design', async () => {
        await expect(StartPage({ searchParams: Promise.resolve({}) })).rejects.toThrow('NEXT_NOT_FOUND');
    });

    it('still opens a saved draft', async () => {
        await expect(DraftPage({ params: Promise.resolve({ draftId: 'draft-1' }) })).resolves.toBeTruthy();
    });
});
