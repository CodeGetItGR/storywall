import '@/app/globals.css';

import type { Decorator, Preview } from '@storybook/nextjs-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { mswLoader } from 'msw-storybook-addon/csf3';
import { NextIntlClientProvider } from 'next-intl';
import { type ReactNode, useEffect, useState } from 'react';
import { sb } from 'storybook/test';

import { rootFontClassName } from '@/components/layout/rootFonts';
import { defaultLocale, type Locale } from '@/i18n/config';
import { FEED_TOUR_SEEN_KEY } from '@/lib/feedEditTour';
import { MODE_SWITCH_TIP_SEEN_KEY } from '@/lib/feedMode';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

import { traceMessages } from './messageTrace';
import { waitForAssets } from './waitForAssets';

// A gift card's QR holds a link built from the page's origin, which differs
// between Storybook runs. hooks/__mocks__/useGiftClaimUrl.ts fixes it.
sb.mock('../hooks/useGiftClaimUrl.ts');

// Traced, so the visual check knows which keys each story reads (see messageTrace.ts).
const messages = { en: traceMessages(en, 'en'), el: traceMessages(el, 'el') } as const;

// A fixed zone and clock keep dates in snapshots the same on every machine.
const STORY_TIME_ZONE = 'Europe/Athens';
const STORY_NOW = new Date('2026-06-15T12:00:00Z');

// Components also read the clock directly ("2 hours ago", countdowns, story
// expiry), so Date answers STORY_NOW too while a story renders.
function freezeClock() {
    const RealDate = Date;
    class StoryDate extends RealDate {
        constructor(...args: [] | ConstructorParameters<DateConstructor>) {
            if (args.length === 0) super(STORY_NOW.getTime());
            else super(...(args as ConstructorParameters<DateConstructor>));
        }
        static now() {
            return STORY_NOW.getTime();
        }
    }
    globalThis.Date = StoryDate as DateConstructor;
    return () => {
        globalThis.Date = RealDate;
    };
}

// The feed editor's tour opens by itself about a second after edit mode does, and the switch's tip a second after the
// switch shows, which a capture may or may not catch. Both count as seen in every story; their own stories open them.
function markFeedTourSeen() {
    try {
        localStorage.setItem(FEED_TOUR_SEEN_KEY, '1');
        localStorage.setItem(MODE_SWITCH_TIP_SEEN_KEY, '1');
    } catch {
        // No storage: the tour may open.
    }
}

function beforeEachStory() {
    markFeedTourSeen();
    return freezeClock();
}

// The app's <html> carries the font classes (see RootDocument); stories render
// inside Storybook's own document, so they are added there.
function StoryDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
    useEffect(() => {
        const html = document.documentElement;
        const classes = [...rootFontClassName.split(' '), 'bg-background'];
        html.classList.add(...classes);
        html.lang = locale;
        return () => html.classList.remove(...classes);
    }, [locale]);

    return (
        <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone={STORY_TIME_ZONE} now={STORY_NOW}>
            {children}
        </NextIntlClientProvider>
    );
}

// A fresh client per story, without retries, so a mocked error shows at once
// and no cached data leaks from one story into the next.
function StoryQueryClient({ children }: { children: ReactNode }) {
    const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } }));
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

// A browser that can't run service workers (some embedded previews) still renders
// every story that doesn't need mocked data, instead of failing them all.
async function startMockWorker() {
    const worker = setupWorker();
    try {
        await worker.start({ onUnhandledRequest: 'bypass', quiet: true });
    } catch (error) {
        console.warn('[MSW] Mocking is off: the service worker could not start.', error);
    }
    return worker;
}

const withProviders: Decorator = (Story, context) => (
    <StoryQueryClient>
        <StoryDocument locale={(context.globals.locale as Locale | undefined) ?? defaultLocale}>
            <Story />
        </StoryDocument>
    </StoryQueryClient>
);

// Renders the story as the React renderer's own mount does, then waits for its fonts and images, so a play
// function never measures or scrolls a half-loaded page. Storybook mounts every story this way, with or without
// a play function.
const mountWhenLoaded: Preview['mount'] = (context) => async (ui) => {
    if (ui !== undefined) context.originalStoryFn = () => ui;
    await context.renderToCanvas();
    await waitForAssets();
    return context.canvas;
};

const preview: Preview = {
    decorators: [withProviders],
    mount: mountWhenLoaded,
    // Stories that show server data add their handlers with msw.use() in beforeEach;
    // any other request reaches the network as usual.
    loaders: [mswLoader(startMockWorker)],
    beforeEach: beforeEachStory,
    globalTypes: {
        locale: {
            description: 'Language',
            toolbar: {
                title: 'Language',
                icon: 'globe',
                items: [
                    { value: 'en', title: 'English' },
                    { value: 'el', title: 'Ελληνικά' },
                ],
                dynamicTitle: true,
            },
        },
    },
    initialGlobals: {
        locale: defaultLocale,
    },
    parameters: {
        nextjs: { appDirectory: true },
        // Any Spring call a story didn't mock answers 404 instead of reaching the
        // network, so a story never depends on a running backend.
        msw: { handlers: { fallback: [http.all('*/api/*', () => HttpResponse.json({ status: 404, errorCode: 'NOT_FOUND' }, { status: 404 }))] } },
        layout: 'padded',
        controls: {
            matchers: { color: /(background|color)$/i, date: /Date$/i },
        },
        viewport: {
            options: {
                mobile: { name: 'Mobile', styles: { width: '375px', height: '812px' }, type: 'mobile' },
                desktop: { name: 'Desktop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
            },
        },
        a11y: { test: 'todo' },
    },
};

export default preview;
