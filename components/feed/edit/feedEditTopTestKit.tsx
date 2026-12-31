import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps, ReactNode } from 'react';
import { vi } from 'vitest';

import { type StoryAppContext, withAppContext } from '@/.storybook/appContext';
import { FeedEditTop } from '@/components/feed/edit/FeedEditTop';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import type { EventDetailResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { FEED_TOUR_SEEN_KEY } from '@/lib/feedEditTour';
import { feedLayoutKeys } from '@/lib/feedLayout';
import { browserStorage, markEditorTourSeen } from '@/lib/invitation/editorTour';
import en from '@/messages/en.json';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

// Edit mode as a test reads it: what it offers, and every request it makes. Shared by the tests that hold hosts' and admins'
// edit mode in place and the ones for a visitor's.

// What a browser has and jsdom doesn't. A phone's screen: the sheets open over the page.
export function stubBrowser() {
    class Observer {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
            return [];
        }
    }
    vi.stubGlobal('ResizeObserver', Observer);
    vi.stubGlobal('IntersectionObserver', Observer);
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} }));
    Element.prototype.scrollIntoView = () => {};
    Element.prototype.scrollTo = () => {};
    window.scrollTo = () => {};
}

export type Answers = Record<string, unknown>;

// Every request goes through here: answered from `answers` by the path's end, else a 404. calls: what was asked, in order.
export function stubServer(answers: Answers = {}) {
    stubBrowser();
    const calls: string[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
            const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, 'http://test');
            calls.push(`${init?.method ?? 'GET'} ${url.pathname}`);
            const key = Object.keys(answers).find((path) => url.pathname.endsWith(path));
            const body = key === undefined ? { status: 404 } : answers[key];
            return new Response(JSON.stringify(body), { status: key === undefined ? 404 : 200, headers: { 'Content-Type': 'application/json' } });
        }),
    );
    return { calls, asked: () => [...new Set(calls)].sort() };
}

export function newQueryClient() {
    return new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } });
}

type AppProps = { app: StoryAppContext; client?: QueryClient; children: ReactNode };

export function TestApp({ app, client = newQueryClient(), children }: AppProps) {
    const context = { parameters: { app } } as unknown as Parameters<typeof withAppContext>[1];
    return (
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={en} timeZone="Europe/Athens">
                <FeedEditorFlagProvider enabled>{withAppContext(() => <>{children}</>, context) as ReactNode}</FeedEditorFlagProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}

type EditOptions = Partial<ComponentProps<typeof FeedEditTop>> & {
    event: EventDetailResponseDto;
    app?: StoryAppContext;
    layout?: FeedLayoutDto;
};

export async function renderFeedEditTop({ event, app, layout, ...props }: EditOptions) {
    // The tour opens by itself once: here only from its "?".
    markEditorTourSeen(browserStorage(), FEED_TOUR_SEEN_KEY);
    const client = newQueryClient();
    if (layout) client.setQueryData(feedLayoutKeys.detail(event.id), layout);
    const view = render(
        <TestApp app={app ?? { event }} client={client}>
            <FeedEditTop
                event={event}
                scope="all"
                guest={{ cover: <FeedCoverBlock event={event} isHost={false} wishlist={false} />, rsvp: null }}
                onDone={vi.fn()}
                cover={<FeedCoverBlock event={event} isHost wishlist={false} editing />}
                rsvp={null}
                {...props}
            />
        </TestApp>,
    );
    await settle();
    return { ...view, client };
}

// Lets answered requests and lazily loaded pieces land.
export async function settle(ms = 50) {
    await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, ms));
    });
}

function nameOf(element: Element): string {
    const label = element.getAttribute('aria-label') ?? (element as HTMLInputElement).labels?.[0]?.textContent;
    if (element instanceof HTMLSelectElement) return `list: ${label ?? element.options[0]?.text}`;
    if (element instanceof HTMLAnchorElement) return `link: ${label ?? element.textContent}`;
    return (label ?? element.textContent ?? '').trim();
}
const namesOf = (elements: Iterable<Element>) => [...elements].map(nameOf);

export const editRow = () => document.querySelector<HTMLElement>('.sticky.top-0')!;
export const rowButtons = () => namesOf(editRow().querySelectorAll('button'));
export const editBar = () => screen.getByRole('navigation', { name: en.FeedEditor.bar });
export const barButtons = () => namesOf(editBar().querySelectorAll('button'));
export const blocks = () => [...document.querySelectorAll<HTMLElement>('[data-editor-section]')];
export const blockNames = () => namesOf(blocks());

const openSheet = () => [...document.querySelectorAll<HTMLElement>('[role="dialog"],[role="complementary"],aside')].at(-1) ?? null;

export async function tap(element: Element) {
    fireEvent.click(element);
    await settle();
}

export async function tapBar(name: string) {
    await tap(within(editBar()).getByRole('button', { name }));
}

// Everything a sheet lets one press, type or pick, by name.
export function sheetControls(): string[] {
    const sheet = openSheet();
    return sheet ? namesOf(sheet.querySelectorAll('button, a[href], input, select, textarea, [role="radio"], [role="switch"]')) : [];
}

export const sheetTitle = () => {
    const sheet = openSheet();
    return sheet && nameOf(sheet);
};

// One block, selected: its own tools, and what its settings offer.
export async function blockReport(block: HTMLElement) {
    await tap(block);
    const tools = namesOf(block.querySelectorAll('.smd-editor button, .contents button, .contents a[href]'));
    const settings = within(editBar()).getByRole('button', { name: en.InvitationEditor.sectionSettings.open });
    if ((settings as HTMLButtonElement).disabled) return { tools: tools.join(' | '), settings: null };
    await tap(settings);
    const controls = sheetControls();
    await closeSheet();
    return { tools: tools.join(' | '), settings: controls.join(' | ') };
}

export async function closeSheet() {
    const [first] = openSheet()?.querySelectorAll('button') ?? [];
    const close = first && [en.InvitationEditor.close, en.InvitationEditor.sectionSettings.done].includes(nameOf(first)) ? first : null;
    if (close) await tap(close);
}
