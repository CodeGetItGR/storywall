import { readFileSync } from 'node:fs';

import { cleanup, render, screen } from '@testing-library/react';
import { useLocale, useMessages, useTranslations } from 'next-intl';
import { preload } from 'react-dom';
import { afterEach, expect, it, vi } from 'vitest';

import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';

const notFound = vi.hoisted(() =>
    vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
);
vi.mock('next/navigation', () => ({ notFound }));
vi.mock('react-dom', async (original) => ({ ...(await original<object>()), preload: vi.fn() }));
vi.mock('next-intl/server', () => ({
    getMessages: async ({ locale }: { locale: string }) => ({
        WishbookPage: { addToWishbook: `words in ${locale}`, other: 'more' },
        AdminPage: { title: 'more' },
    }),
}));
vi.mock('@/components/designs/proof/DesignProofPage', () => ({
    DesignProofPage: function Shown({ editing, lang, kept }: { editing: boolean; lang: string; kept: ProofDesign | null }) {
        const own = useTranslations('WishbookPage')('addToWishbook');
        return (
            <>
                <p>{`${lang} ${editing ? 'edit' : 'guest'}, ${useLocale()}: ${own}`}</p>
                <output>{JSON.stringify({ words: useMessages(), kept: kept?.pack?.name })}</output>
            </>
        );
    },
}));

import Page, { metadata } from './page';

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.mocked(preload).mockClear();
});
const given = () => JSON.parse(screen.getByRole('status').textContent!) as { words: object; kept?: string };

it.each([
    [{}, 'el guest, el: words in el'],
    [{ edit: '1', lang: 'en' }, 'en edit, en: words in en'],
])('shows the circus with %j, the app’s own words in the same language', async (params, shown) => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    render(await Page({ searchParams: Promise.resolve(params) }));
    expect(screen.getByText(shown)).toBeTruthy();
});

// All of them are about 150 kB on the wire, most of a second on a slow line before anything shows.
it('sends a guest only the app’s words that the page has, and a host who edits all of them', async () => {
    render(await Page({ searchParams: Promise.resolve({}) }));
    expect(given().words).toEqual({ WishbookPage: { addToWishbook: 'words in el' } });
    cleanup();
    render(await Page({ searchParams: Promise.resolve({ edit: '1' }) }));
    expect(given().words).toEqual({ WishbookPage: { addToWishbook: 'words in el', other: 'more' }, AdminPage: { title: 'more' } });
});

it('comes from a build with its design compiled, and has the curtain’s pictures asked for first', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    render(await Page({ searchParams: Promise.resolve({}) }));
    expect(given().kept).toBe('Το τσίρκο');
    expect(vi.mocked(preload).mock.calls.map(([url]) => url)).toEqual(['/design-proof/img/curtain.webp', '/design-proof/img/flags.webp']);
    vi.mocked(preload).mockClear();
    cleanup();
    // A host who edits has no curtain.
    render(await Page({ searchParams: Promise.resolve({ edit: '1' }) }));
    expect(given().kept).toBe('Το τσίρκο');
    expect(preload).not.toHaveBeenCalled();
});

it('has the browser compile it in development, so a change to its files shows after a reload', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    render(await Page({ searchParams: Promise.resolve({}) }));
    expect(given().kept).toBeUndefined();
});

it('isn’t there on the production site, and never in a search', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow('NEXT_NOT_FOUND');
    expect(metadata.robots).toEqual({ index: false, follow: false });
});

// The designer's own page lies in public/, so the production site serves it whatever the proof page answers.
it('keeps the designer’s page out of a search too', () => {
    const page = new DOMParser().parseFromString(readFileSync('public/design-proof/index.html', 'utf8'), 'text/html');
    expect(page.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
});
