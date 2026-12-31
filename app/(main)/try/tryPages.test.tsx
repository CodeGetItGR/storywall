// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

import TryDesignLayout, { generateMetadata } from '@/app/(main)/try/layout';
import { prefetchTryDesign } from '@/lib/invitationTrial/serverPrefetch';
import { showsTryDesign } from '@/lib/tryDesignRelease';

vi.mock('next/navigation', () => ({
    notFound: () => {
        throw new Error('404');
    },
}));
vi.mock('next-intl/server', () => ({ getTranslations: async () => (key: string) => key, getLocale: async () => 'el' }));
vi.mock('@/lib/tryDesignRelease', () => ({ showsTryDesign: vi.fn() }));
vi.mock('@/app/(main)/try/PageClient', () => ({ default: () => null }));
vi.mock('@/lib/invitation/serverThemeCatalogue', () => ({
    fetchPublicTheme: async (slug: string) => (slug === 'olive' ? { slug, eventType: 'WEDDING' } : null),
}));
vi.mock('@/lib/invitation/serverUploadedFonts', () => ({ fetchUploadedFonts: async () => [{ id: 'f-1' }] }));
vi.mock('@/lib/api/serverFetch', () => ({
    serverPublicConfigGet: vi.fn(async () => ({ modules: [] })),
    serverPublicGet: vi.fn(async () => [{ id: 'plan' }]),
}));

const keysOf = async (design: string | null) => (await prefetchTryDesign(design)).queries.map(({ queryKey }) => queryKey[0]).sort();

describe('the pages of trying a design', () => {
    beforeEach(() => vi.mocked(showsTryDesign).mockReturnValue(true));

    it('are not there while it is closed', () => {
        vi.mocked(showsTryDesign).mockReturnValue(false);
        expect(() => TryDesignLayout({ children: null })).toThrow('404');
    });

    // The page itself never scrolls (RootDocument): without a scroll area of its own the invitation is cut at the screen's end.
    it('scroll by themselves', () => {
        const page = TryDesignLayout({ children: null });
        expect(page.type).toBe('main');
        expect(page.props.className.split(' ')).toEqual(expect.arrayContaining(['h-full', 'overflow-y-auto']));
    });

    it('stay out of search engines, with the title of the editor', async () => {
        expect(await generateMetadata()).toMatchObject({ title: 'metaTitle', robots: { index: false } });
    });

    it('prefetch what is public of the design, and nothing of the invitation', async () => {
        expect(await keysOf('olive')).toEqual(['app-config', 'invitation-fonts', 'invitationThemes', 'plan-tiers']);
        expect(await keysOf('gone')).toEqual(['app-config', 'invitation-fonts']);
        expect(await keysOf(null)).toEqual(['app-config', 'invitation-fonts']);
    });

    it('open without the parts that did not load', async () => {
        const { serverPublicConfigGet } = await import('@/lib/api/serverFetch');
        vi.mocked(serverPublicConfigGet).mockRejectedValueOnce(new Error('down'));
        expect(await keysOf(null)).toEqual(['invitation-fonts']);
    });
});
