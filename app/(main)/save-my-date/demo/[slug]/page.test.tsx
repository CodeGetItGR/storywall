import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubIntersectionObserver } from '@/components/saveMyDate/invitation/effects/__fixtures__/fakeIntersectionObserver';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';
import { routes } from '@/lib/routes';
import { WIZARD_PREVIEW_EVENT_ID } from '@/lib/wizardThemePreview';
import en from '@/messages/en.json';

// next/font only works inside a Next build.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
vi.mock('next-intl/server', () => ({
    getLocale: async () => 'en',
    getTranslations: async (namespace: keyof typeof en) => (key: string) => (en[namespace] as Record<string, string>)[key],
}));
const notFound = vi.hoisted(() =>
    vi.fn(() => {
        throw new Error('NEXT_NOT_FOUND');
    }),
);
vi.mock('next/navigation', async (importOriginal) => ({ ...(await importOriginal<typeof import('next/navigation')>()), notFound }));
// What the browser asks the API for.
const browser = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/api/client')>()),
    api: { get: browser.get },
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: false, user: null }) }));

import Page, { generateMetadata } from './page';

const fetchMock = vi.fn();

function backend(themeStatus = 200) {
    fetchMock.mockImplementation(async (url: string) => {
        if (url.endsWith(`/api/invitation-themes/${THEME_PUBLIC_DTO.slug}`) && themeStatus === 200) {
            return new Response(JSON.stringify(THEME_PUBLIC_DTO), { status: 200 });
        }
        return new Response(null, { status: themeStatus === 200 ? 404 : themeStatus });
    });
}

const page = (slug: string) => Page({ params: Promise.resolve({ slug }) });

async function renderPage(slug = THEME_PUBLIC_DTO.slug) {
    render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <NextIntlClientProvider locale="en" messages={en} timeZone="Europe/Athens">
                {await page(slug)}
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
        observe() {}
        unobserve() {}
        disconnect() {}
    });
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
    stubIntersectionObserver();
    browser.get.mockResolvedValue([]);
    vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe("a design's live demo", () => {
    it("draws the design as today's invitation, ending with the StoryWall line", async () => {
        backend();
        await renderPage();
        // The feed's own cover, not the old invitation's top.
        expect(document.querySelector('[data-event-scope]')).not.toBeNull();
        const line = screen.getByText(en.FeedLayout.madeWith).closest('a');
        expect(line).toHaveAttribute('href', routes.landing);
        expect(document.body.textContent).not.toMatch(/SaveMyDate/i);
        await waitFor(() => expect(browser.get).toHaveBeenCalled());
        expect(browser.get.mock.calls.map(([path]) => String(path)).filter((path) => path.includes(WIZARD_PREVIEW_EVENT_ID))).toEqual([]);
    });

    it('counts down to a date still to come', async () => {
        vi.useFakeTimers({ now: new Date('2030-03-01T10:00:00Z'), toFake: ['Date'] });
        backend();
        await renderPage();
        expect(screen.getAllByText(/2030/).length).toBeGreaterThan(0);
        expect(document.body.textContent).not.toMatch(/2026/);
    });

    it('is a 404 for a design that is not there, or an address that names none', async () => {
        backend();
        await expect(page('no-such-theme')).rejects.toThrow('NEXT_NOT_FOUND');
        fetchMock.mockClear();
        await expect(page('../admin')).rejects.toThrow('NEXT_NOT_FOUND');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('fails, rather than showing a 404, when the backend does', async () => {
        backend(503);
        await expect(page(THEME_PUBLIC_DTO.slug)).rejects.toThrow('503');
        expect(notFound).not.toHaveBeenCalled();
    });

    it('is never indexed', async () => {
        expect(await generateMetadata()).toEqual({ title: en.SaveMyDatePreview.metaTitle, robots: { index: false, follow: false } });
    });

    it('is not there on the production site before launch', async () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_APP_ENV', 'production');
        backend();
        await expect(page(THEME_PUBLIC_DTO.slug)).rejects.toThrow('NEXT_NOT_FOUND');
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
