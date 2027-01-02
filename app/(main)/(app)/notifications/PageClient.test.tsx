import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { NotificationResponseDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

import NotificationsPage from './PageClient';

vi.mock('next/navigation', () => ({
    usePathname: () => '/notifications',
    useRouter: () => ({ push: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));

// Always in view, like a sentinel under a short list.
class FakeIntersectionObserver {
    constructor(private readonly callback: IntersectionObserverCallback) {}
    observe(target: Element) {
        this.callback([{ isIntersecting: true, target } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    disconnect() {}
}

function notification(id: string, category: 'BILLING' | 'SYSTEM'): NotificationResponseDto {
    return {
        id,
        recipientMemberId: 'm-1',
        eventId: 'e-1',
        eventTitle: 'Maria & Nikos',
        type: 'REPORT_OUTCOME',
        category,
        severity: 'INFO',
        title: `Title ${id}`,
        body: `Body ${id}`,
        ctaLabel: null,
        ctaTarget: null,
        ctaParams: {},
        expiresAt: null,
        referenceType: null,
        referenceId: null,
        payload: {},
        readAt: null,
        createdAt: '2026-12-01T10:00:00Z',
        deletedAt: null,
    };
}

const emptyTitle = messages.NotificationsPage.emptyState.title;

describe('NotificationsPage filters', () => {
    let pages: NotificationResponseDto[][];
    let requestedPages: number[];
    // Holds back every page after the first until the test lets it through.
    let releaseOlderPages: () => void;

    beforeEach(() => {
        requestedPages = [];
        const olderPages = new Promise<void>((resolve) => {
            releaseOlderPages = resolve;
        });
        vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
        vi.stubGlobal(
            'fetch',
            vi.fn(async (input: RequestInfo | URL) => {
                const url = new URL(String(input), 'http://localhost');
                if (url.pathname.endsWith('/unread-count')) return Response.json({ unreadCount: 0 });
                const number = Number(url.searchParams.get('page'));
                requestedPages.push(number);
                if (number > 0) await olderPages;
                return Response.json({ content: pages[number], page: { number, size: 1, totalElements: pages.length, totalPages: pages.length } });
            }),
        );
    });

    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
    });

    function renderPage() {
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        render(
            <QueryClientProvider client={queryClient}>
                <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
                    <NotificationsPage />
                </NextIntlClientProvider>
            </QueryClientProvider>,
        );
    }

    function showBilling() {
        fireEvent.click(screen.getByRole('button', { name: messages.NotificationsPage.filters.billing }));
    }

    it('keeps loading until an older page matches the filter', async () => {
        pages = [[notification('a', 'SYSTEM')], [notification('b', 'SYSTEM')], [notification('c', 'BILLING')]];
        renderPage();
        await screen.findByText('Title a');
        showBilling();

        expect(screen.queryByText(emptyTitle)).not.toBeInTheDocument();

        releaseOlderPages();

        expect(await screen.findByText('Title c')).toBeInTheDocument();
        expect(screen.queryByText('Title a')).not.toBeInTheDocument();
        expect(requestedPages).toEqual([0, 1, 2]);
    });

    it('says there are none only once every page has been read', async () => {
        pages = [[notification('a', 'SYSTEM')], [notification('b', 'SYSTEM')]];
        renderPage();
        await screen.findByText('Title a');
        showBilling();

        expect(screen.queryByText(emptyTitle)).not.toBeInTheDocument();

        releaseOlderPages();

        expect(await screen.findByText(emptyTitle)).toBeInTheDocument();
        expect(requestedPages).toEqual([0, 1]);
    });

    it('shows the empty state at once for an empty inbox', async () => {
        pages = [[]];
        renderPage();

        await waitFor(() => expect(screen.getByText(emptyTitle)).toBeInTheDocument());
        expect(requestedPages).toEqual([0]);
    });
});
