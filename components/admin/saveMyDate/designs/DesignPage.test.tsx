import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DesignPage } from '@/components/admin/saveMyDate/designs/DesignPage';
import { storyTheme } from '@/components/admin/saveMyDate/themes/invitationThemeStoryData';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import type { AdminDesignVersionDto } from '@/lib/adminDesigns';
import type { AdminInvitationThemeDto } from '@/lib/adminInvitationThemes';
import { ApiError } from '@/lib/api/client';
import messages from '@/messages/en.json';

const server = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/api/client')>()), api: server }));
// Node gets Sentry's server build, whose boundary catches nothing. A browser gets this one.
vi.mock('@sentry/nextjs', async () => ({ ErrorBoundary: (await import('@sentry/react')).ErrorBoundary }));
vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { style: { fontFamily: 'Playpen Sans' }, variable: '' } }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
}

const THEME = '/api/admin/invitation-themes/design-1';
const version = (number: number, overrides: Partial<AdminDesignVersionDto> = {}): AdminDesignVersionDto => ({
    id: `version-${number}`,
    number,
    createdAt: `2026-12-2${number}T10:00:00Z`,
    publishedAt: null,
    live: false,
    fileBytes: 1_572_864,
    ...overrides,
});
const live = { live: true, publishedAt: '2026-12-22T11:00:00Z' };
// Its parents alone: these tests are of the page around the drawing, and all of the circus takes long to draw each time.
const PACK = { ...keptDesign.pack, sections: { parents: keptDesign.pack!.sections.parents } };

let design: AdminInvitationThemeDto;
let versions: AdminDesignVersionDto[];
let events: number;
let packs: Record<number, unknown>;

function renderPage() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
                <DesignPage designId="design-1" still />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}
const row = async (number: number) => (await screen.findByRole('button', { name: `Version ${number}` })).closest('tr')!;
const drawn = () => screen.findByRole('group', { name: 'Ευάγγελος' });
const dialog = () => screen.findByRole('dialog');
const confirm = async () => within(await dialog()).getByRole('button', { name: 'Publish' });

beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    vi.stubGlobal('ResizeObserver', Observer);
    vi.stubGlobal('IntersectionObserver', Observer);
    design = storyTheme({ id: 'design-1', name: 'Το τσίρκο', slug: 'to-tsirko', eventType: 'BAPTISM', kind: 'PACK', status: 'DRAFT', liveVersion: null, revision: 4 });
    versions = [version(1)];
    events = 0;
    packs = {};
    server.get.mockImplementation(async (path: string) => {
        if (path === THEME) return design;
        if (path === `${THEME}/versions`) return { events, versions };
        if (path === '/api/invitation-fonts/files') return [];
        const number = Number(path.split('/').at(-1));
        return { version: versions[0], pack: packs[number] ?? PACK, report: { errors: [], warnings: [] }, pictureUrls: keptDesign.urls };
    });
    server.post.mockImplementation(async () => design);
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

describe('DesignPage', () => {
    it('lists the versions, newest first, and draws the newest', async () => {
        versions = [version(3), version(2, live), version(1, { publishedAt: '2026-12-21T11:00:00Z' })];
        renderPage();
        expect(await screen.findByRole('heading', { level: 1, name: 'Το τσίρκο' })).toBeInTheDocument();
        expect(within(await row(3)).getByText('Draft')).toBeInTheDocument();
        expect(within(await row(3)).getByText('1.5 MB')).toBeInTheDocument();
        expect(within(await row(2)).getByText('Live')).toBeInTheDocument();
        expect(within(await row(1)).getByText('Earlier')).toBeInTheDocument();
        await drawn();
        expect(server.get).toHaveBeenCalledWith(`${THEME}/versions/3`);
        expect(within(await row(2)).queryByRole('button', { name: /Publish|Go back/ })).toBeNull();
    });

    it('draws the version that is picked, on a phone’s width or the page’s', async () => {
        versions = [version(2), version(1)];
        renderPage();
        await drawn();
        fireEvent.click(within(await row(1)).getByRole('button', { name: 'Version 1' }));
        await waitFor(() => expect(server.get).toHaveBeenCalledWith(`${THEME}/versions/1`));
        const frame = (await drawn()).parentElement!;
        expect(frame).toHaveClass('max-w-97.5');
        fireEvent.click(screen.getByRole('button', { name: 'Desktop' }));
        expect(frame).not.toHaveClass('max-w-97.5');
    });

    it('draws a design for weddings with a sample wedding', async () => {
        design = { ...design, eventType: 'WEDDING' };
        renderPage();
        expect(await screen.findByRole('group', { name: 'Μαρία & Γιάννης' })).toBeInTheDocument();
    });

    it('says who will see a version before it goes out', async () => {
        renderPage();
        await drawn();
        fireEvent.click(await screen.findByRole('button', { name: 'Publish' }));
        const question = within(await dialog());
        expect(question.getByRole('heading', { name: 'Publish version 1?' })).toBeInTheDocument();
        expect(question.getByText('Hosts will be able to pick it.')).toBeInTheDocument();
        await waitFor(async () => expect(await confirm()).toBeEnabled());
        fireEvent.click(await confirm());
        await waitFor(() => expect(server.post).toHaveBeenCalledWith(`${THEME}/versions/1/publish`, { revision: 4 }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it.each([
        [0, 'No event uses it yet.'],
        [1, '1 event will show it.'],
        [7, '7 events will show it.'],
    ])('counts the events of a design that is already out: %i', async (count, line) => {
        design = { ...design, status: 'ACTIVE', liveVersion: 1 };
        versions = [version(2), version(1, live)];
        events = count;
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: 'Publish' }));
        expect(within(await dialog()).getByText(line)).toBeInTheDocument();
    });

    it('goes back to an earlier version, which is drawn first', async () => {
        design = { ...design, status: 'ACTIVE', liveVersion: 2 };
        versions = [version(2, live), version(1, { publishedAt: '2026-12-21T11:00:00Z' })];
        renderPage();
        fireEvent.click(await screen.findByRole('button', { name: 'Go back to version 1' }));
        await waitFor(async () => expect(await confirm()).toBeEnabled());
        expect(server.get).toHaveBeenCalledWith(`${THEME}/versions/1`);
        fireEvent.click(await confirm());
        await waitFor(() => expect(server.post).toHaveBeenCalledWith(`${THEME}/versions/1/publish`, { revision: 4 }));
    });

    it('says why the server refused, and asks it what is there now', async () => {
        server.post.mockRejectedValue(new ApiError(409, { errorCode: 5201 }));
        renderPage();
        await drawn();
        fireEvent.click(await screen.findByRole('button', { name: 'Publish' }));
        await waitFor(async () => expect(await confirm()).toBeEnabled());
        design = { ...design, revision: 5 };
        fireEvent.click(await confirm());
        expect(await within(await dialog()).findByRole('alert')).toBeInTheDocument();
        await waitFor(async () => expect(await confirm()).toBeEnabled());
        fireEvent.click(await confirm());
        await waitFor(() => expect(server.post).toHaveBeenLastCalledWith(`${THEME}/versions/1/publish`, { revision: 5 }));
    });

    it('doesn’t publish a version it can’t draw', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        packs = { 1: { ...keptDesign.pack, format: 2 } };
        renderPage();
        expect(await screen.findByText("This theme can't be shown.")).toBeInTheDocument();
        fireEvent.click(await screen.findByRole('button', { name: 'Publish' }));
        expect(await confirm()).toBeDisabled();
    });

    it('stays up when the drawing breaks, and doesn’t publish it', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.stubGlobal('ResizeObserver', undefined);
        renderPage();
        expect(await screen.findByText("This theme can't be shown.")).toBeInTheDocument();
        fireEvent.click(await screen.findByRole('button', { name: 'Publish' }));
        expect(await confirm()).toBeDisabled();
    });

    it('takes the next file for the same design', async () => {
        renderPage();
        await drawn();
        fireEvent.click(screen.getByRole('button', { name: 'New version' }));
        const drawer = within(await dialog());
        expect(drawer.getByRole('heading', { name: 'New version' })).toBeInTheDocument();
        expect(drawer.getByRole('button', { name: 'Save version' })).toBeDisabled();
        expect(drawer.getByLabelText('Zip file Choose file')).toBeInTheDocument();
    });

    it('says so when there is no such design', async () => {
        server.get.mockRejectedValue(new ApiError(404, { errorCode: 1001 }));
        renderPage();
        expect(await screen.findByRole('alert')).toBeInTheDocument();
    });
});
