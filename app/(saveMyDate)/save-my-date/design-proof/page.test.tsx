import { readFileSync } from 'node:fs';

import { cleanup, render, screen } from '@testing-library/react';
import { useLocale, useTranslations } from 'next-intl';
import { afterEach, expect, it, vi } from 'vitest';

const notFound = vi.hoisted(() =>
    vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
);
vi.mock('next/navigation', () => ({ notFound }));
vi.mock('next-intl/server', () => ({
    getMessages: async ({ locale }: { locale: string }) => ({ WishbookPage: { addToWishbook: `words in ${locale}` } }),
}));
vi.mock('@/components/designs/proof/DesignProofPage', () => ({
    DesignProofPage: function Shown({ editing, lang }: { editing: boolean; lang: string }) {
        const own = useTranslations('WishbookPage')('addToWishbook');
        return <p>{`${lang} ${editing ? 'edit' : 'guest'}, ${useLocale()}: ${own}`}</p>;
    },
}));

import Page, { metadata } from './page';

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
});

it.each([
    [{}, 'el guest, el: words in el'],
    [{ edit: '1', lang: 'en' }, 'en edit, en: words in en'],
])('shows the circus with %j, the app’s own words in the same language', async (params, shown) => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    render(await Page({ searchParams: Promise.resolve(params) }));
    expect(screen.getByText(shown)).toBeTruthy();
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
