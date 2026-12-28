import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';

import { circusEvent, circusLayout } from '@/components/designs/feed/designedFeedData';
import { aroundDesigned, designServer, stubBrowser } from '@/components/designs/feed/testDesignedFeed';
import { FeedEditTop } from '@/components/feed/edit/FeedEditTop';
import { feedLayoutKeys } from '@/lib/feedLayout';

// A host edits an invitation with a design made of files (KAN-363) and the design's code can't be fetched, as when the
// connection is gone. What they changed is only on this page, so the editor has to stay.

vi.hoisted(() => {
    process.env.NEXT_PUBLIC_API_BASE_URL = 'http://api.test';
});
// The build's own swap for the app's pages. Outside it next/dynamic is the older one, which shows nothing instead of failing.
vi.mock('next/dynamic', async () => ({ default: (await import('next/dist/shared/lib/app-dynamic')).default }));
vi.mock('@/components/feed/layout/LazyFeedDesignTop', async () => {
    const { default: dynamic } = await import('next/dynamic');
    return { LazyFeedDesignTop: dynamic(() => Promise.reject(new Error('ChunkLoadError'))) };
});
vi.mock('@/components/designs/feed/DesignSectionPicture', () => {
    throw new Error('ChunkLoadError');
});
vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { variable: 'playpen', className: 'playpen' } }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: 'fonts' }));
vi.mock('next/navigation', () => ({
    usePathname: () => '/events/evt-circus/feed',
    useSearchParams: () => new URLSearchParams(),
    useRouter: () => ({ push() {}, replace() {}, refresh() {}, prefetch() {} }),
}));
vi.mock('@sentry/nextjs', async () => ({ ErrorBoundary: (await import('@sentry/react')).ErrorBoundary, captureException: vi.fn() }));

vi.setConfig({ testTimeout: 60_000 });
beforeAll(() => designServer.listen({ onUnhandledRequest: 'bypass' }));
afterAll(() => designServer.close());

let saves = 0;
beforeEach(() => {
    stubBrowser();
    saves = 0;
    designServer.use(
        http.get('*/api/invitation-*', () => HttpResponse.json([])),
        http.put('*/feed-layout', () => {
            saves += 1;
            return HttpResponse.json({ revision: 2, updatedAt: '2026-12-28T10:05:00Z' });
        }),
    );
    // React writes down an error that a boundary catches.
    vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
    cleanup();
    designServer.resetHandlers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const EVENT = circusEvent();
const button = (name: string) => screen.getByRole('button', { name });

// The import fails a moment after the first drawing.
async function edit(layout = circusLayout()) {
    const { client, wrap } = aroundDesigned({ as: 'host', event: EVENT, lang: 'el', isLoading: false });
    client.setQueryData(feedLayoutKeys.detail(EVENT.id), layout);
    const cover = <h1>The app&apos;s own cover</h1>;
    render(wrap(<FeedEditTop event={EVENT} scope="all" guest={{ cover, rsvp: null }} cover={cover} rsvp={<p>The reply</p>} onDone={vi.fn()} />));
    await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 500))));
}

it('keeps the editor, in the app’s own look, and saves', async () => {
    await edit();
    expect(document.querySelector('.dz_page')).toBeNull();
    const [, block] = document.querySelectorAll<HTMLElement>('[data-editor-section]');
    fireEvent.click(block);
    fireEvent.click(within(block).getByRole('button', { name: 'Απόκρυψη ενότητας' }));
    await act(async () => void fireEvent.click(button('Αποθήκευση')));
    await waitFor(() => expect(saves).toBe(1));
});

it('shows the app’s own picture of a section in Add section', async () => {
    await edit(circusLayout([]));
    fireEvent.click(button('Προσθήκη ενότητας'));
    fireEvent.click(await screen.findByRole('button', { name: 'Προεπισκόπηση: Νονοί' }));
    const picture = await screen.findByRole('dialog', { name: 'Νονοί' });
    await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 500))));
    expect(picture.isConnected).toBe(true);
    expect(picture.querySelector('.smd-invitation')).not.toBeNull();
});
