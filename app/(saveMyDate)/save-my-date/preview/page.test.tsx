import { cleanup, render } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubIntersectionObserver } from '@/components/saveMyDate/invitation/effects/__fixtures__/fakeIntersectionObserver';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';
import en from '@/messages/en.json';

// next/font only works inside a Next build.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

// The real page, loader and renderer; only the network, the locale and notFound are stubbed.
vi.mock('next-intl/server', () => ({
    getLocale: async () => 'en',
    getTranslations: async (namespace: keyof typeof en) => (key: string) => (en[namespace] as Record<string, string>)[key],
}));
const notFound = vi.hoisted(() =>
    vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
);
const redirect = vi.hoisted(() =>
    vi.fn((path: string) => {
        throw new Error(`NEXT_REDIRECT ${path}`);
    }),
);
vi.mock('next/navigation', () => ({ notFound, redirect }));

import Page, { generateMetadata } from './page';

const fetchMock = vi.fn();

// Only the font catalogue is asked, and it answers an empty list.
function backend() {
    fetchMock.mockImplementation(async (url: string) => {
        if (url.includes('/api/invitation-fonts/files')) return new Response('[]', { status: 200 });
        throw new Error(`Unexpected fetch ${url}`);
    });
}

async function renderPage(params: Record<string, string> = {}) {
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            {await Page({ searchParams: Promise.resolve(params) })}
        </NextIntlClientProvider>,
    );
}

const imageSources = () => [...document.querySelectorAll('img')].map((img) => img.getAttribute('src'));

beforeEach(() => {
    // jsdom has no ResizeObserver, and the sample's fitted texts need one.
    vi.stubGlobal('ResizeObserver', class {
        observe() {}
        disconnect() {}
    });
    // Sections with effects watch for coming on screen.
    stubIntersectionObserver();
    fetchMock.mockReset();
    notFound.mockClear();
    vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe('Save my date preview page', () => {
    it("sends a link that names a theme to the theme's live demo", async () => {
        backend();
        await expect(Page({ searchParams: Promise.resolve({ theme: THEME_PUBLIC_DTO.slug }) })).rejects.toThrow('NEXT_REDIRECT /save-my-date/demo/sample-wedding-001');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('is a 404 without asking the backend when the link names no valid slug', async () => {
        backend();
        await expect(Page({ searchParams: Promise.resolve({ theme: '../admin' }) })).rejects.toThrow('NEXT_NOT_FOUND');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('keeps the made-up sample without a theme', async () => {
        backend();
        await renderPage({ date: 'calendar', lang: 'en' });
        expect(document.querySelector('[data-section-id="s-top"]')).not.toBeNull();
        expect(imageSources()).toContain('/images/couple-hero.png');
    });

    it('is never indexed', async () => {
        expect(await generateMetadata()).toEqual({ title: en.SaveMyDatePreview.metaTitle, robots: { index: false, follow: false } });
    });

    it('is not there on the production site before launch', async () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production');
        backend();
        await expect(Page({ searchParams: Promise.resolve({ theme: THEME_PUBLIC_DTO.slug }) })).rejects.toThrow('NEXT_NOT_FOUND');
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
