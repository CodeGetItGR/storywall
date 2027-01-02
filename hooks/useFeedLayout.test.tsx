import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useFeedLayout } from '@/hooks/useFeedLayout';
import { ApiError } from '@/lib/api/client';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { presignedUrlRefreshMs } from '@/lib/presignedUrls';

const get = vi.fn();
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/api/client')>()),
    api: { get: (...args: unknown[]) => get(...args) },
}));

const event = { id: 'e-1', theme: null } as unknown as EventDetailResponseDto;

const savedWith = (url: string) => ({ themeSlug: null, revision: 1, document: defaultFeedLayout(), design: null, imageUrls: { bg: url }, updatedAt: '' });

function wrapper({ children }: { children: ReactNode }) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

afterEach(() => get.mockReset());

// The starter prompt reads next-intl, which these tests do not provide.
vi.mock('@/hooks/useFeedStarterPrompt', () => ({ useFeedStarterPrompt: () => undefined }));

// New sections' headings and hints read next-intl, which these tests do not provide: the real Greek messages stand in (KAN-294).
vi.mock('@/hooks/useSectionCopy', async () => {
    const { sectionCopy } = await import('@/lib/invitation/__fixtures__/sectionStart');
    const copy = sectionCopy('el');
    return { useSectionCopy: () => copy };
});
vi.mock('@/hooks/useSectionHinter', async () => {
    const { sectionHinter } = await import('@/lib/invitation/__fixtures__/sectionStart');
    const hinter = sectionHinter('el', 'wedding');
    return { useSectionHinter: () => hinter };
});

describe('useFeedLayout', () => {
    it('asks nothing and draws the default layout while the flag is off', () => {
        const { result } = renderHook(() => useFeedLayout(event, { enabled: false }), { wrapper });
        expect(get).not.toHaveBeenCalled();
        expect(result.current.document).toEqual(defaultFeedLayout());
    });

    it('ignores a cached layout while the flag is off', () => {
        const client = new QueryClient();
        client.setQueryData(['events', 'e-1', 'feed-layout'], {
            themeSlug: null,
            revision: 9,
            document: defaultFeedLayout(),
            design: null,
            imageUrls: {},
            updatedAt: '',
        });
        const cached = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
        const { result } = renderHook(() => useFeedLayout(event, { enabled: false }), { wrapper: cached });
        expect(result.current.revision).toBe(0);
    });

    it('reads the saved layout', async () => {
        const base = defaultFeedLayout();
        get.mockResolvedValue({
            themeSlug: null,
            revision: 2,
            document: { ...base, sections: [...base.sections, SAMPLE_SECTIONS.faq] },
            design: null,
            imageUrls: {},
            updatedAt: '',
        });
        const { result } = renderHook(() => useFeedLayout(event, { enabled: true }), { wrapper });
        await waitFor(() => expect(result.current.revision).toBe(2));
        expect(get).toHaveBeenCalledWith('/api/events/e-1/feed-layout');
        expect(result.current.document.sections.map((section) => section.type)).toContain('faq');
    });

    it('treats a 404 as nothing saved', async () => {
        get.mockRejectedValue(new ApiError(404, null));
        const { result } = renderHook(() => useFeedLayout(event, { enabled: true }), { wrapper });
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.document).toEqual(defaultFeedLayout());
    });

    it("starts a new Save my date event's feed with its type's sections, shown (KAN-295)", async () => {
        get.mockRejectedValue(new ApiError(404, null));
        const fresh = {
            ...event,
            eventType: 'WEDDING',
            modules: [{ moduleKey: 'save_my_date', isAvailable: true }],
            createdAt: '2026-12-01T10:00:00Z',
        } as unknown as EventDetailResponseDto;
        const { result } = renderHook(() => useFeedLayout(fresh, { enabled: true }), { wrapper });
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        const started = result.current.document.sections.filter((section) => section.id.startsWith('feed-start-'));
        expect(started.map((section) => section.type)).toEqual(['invitation', 'date', 'countdown', 'locations', 'gallery', 'contact']);
        expect(started.every((section) => section.visible)).toBe(true);
    });

    it('renews its picture links before they expire', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        let reads = 0;
        get.mockImplementation(async () => ({ ...savedWith(`/bg?${++reads}`) }));
        const { result } = renderHook(() => useFeedLayout(event, { enabled: true }), { wrapper });
        await waitFor(() => expect(result.current.media('bg')).toBe('/bg?1'));
        await act(() => vi.advanceTimersByTimeAsync(presignedUrlRefreshMs(undefined)));
        expect(result.current.media('bg')).toBe('/bg?2');
        vi.useRealTimers();
    });

    it('draws the default layout when the call fails', async () => {
        get.mockRejectedValue(new ApiError(500, null));
        const { result } = renderHook(() => useFeedLayout(event, { enabled: true }), { wrapper });
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.document).toEqual(defaultFeedLayout());
    });
});
