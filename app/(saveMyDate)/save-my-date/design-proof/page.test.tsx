import { readFileSync } from 'node:fs';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const notFound = vi.hoisted(() =>
    vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
);
vi.mock('next/navigation', () => ({ notFound }));
vi.mock('next-intl/server', () => ({ getLocale: async () => 'el', getMessages: async () => ({}) }));
vi.mock('@/components/designs/proof/DesignProofPage', () => ({
    DesignProofPage: ({ editing, lang }: { editing: boolean; lang: string }) => <p>{`${lang} ${editing ? 'edit' : 'guest'}`}</p>,
}));

import Page, { metadata } from './page';

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
});

it.each([
    [{}, 'el guest'],
    [{ edit: '1', lang: 'en' }, 'en edit'],
])('shows the troupe with %j', async (params, shown) => {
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
