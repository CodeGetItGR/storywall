import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedEditTour } from '@/hooks/useFeedEditTour';
import { FEED_TOUR_SEEN_KEY } from '@/lib/feedEditTour';
import { EDITOR_TOUR_DELAY_MS, EDITOR_TOUR_SEEN_KEY } from '@/lib/invitation/editorTour';
import { sampleDraftDocument } from '@/lib/invitation/sampleDraft';

const apiGet = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/client', () => ({ api: { get: (...args: unknown[]) => apiGet(...args) } }));

const sections = sampleDraftDocument().sections;
const frameSections = sections.filter((section) => section.type === 'photoFrame');

function wrapper({ children }: { children: ReactNode }) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return (
        <NextIntlClientProvider locale="el" messages={{}}>
            <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </NextIntlClientProvider>
    );
}

describe('useFeedEditTour', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        localStorage.removeItem(FEED_TOUR_SEEN_KEY);
        localStorage.removeItem(EDITOR_TOUR_SEEN_KEY);
        document.body.innerHTML = '';
    });
    afterEach(() => vi.useRealTimers());

    it('opens by itself the first time, apart from the Save my date tour', () => {
        const { result } = renderHook(() => useFeedEditTour({ enabled: true, sections: frameSections, coverFrame: false }), { wrapper });
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS));

        expect(result.current.tour.step?.id).toBe('welcome');
        expect(localStorage.getItem(FEED_TOUR_SEEN_KEY)).toBe('1');
        expect(localStorage.getItem(EDITOR_TOUR_SEEN_KEY)).toBeNull();
    });

    it('waits while edit mode opened on its themes, then opens', () => {
        const { result, rerender } = renderHook(
            ({ waiting }) => useFeedEditTour({ enabled: true, waiting, sections: frameSections, coverFrame: false }),
            { wrapper, initialProps: { waiting: true } },
        );
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS * 2));
        expect(result.current.tour.isOpen).toBe(false);
        expect(localStorage.getItem(FEED_TOUR_SEEN_KEY)).toBeNull();

        rerender({ waiting: false });
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS));
        expect(result.current.tour.step?.id).toBe('welcome');
    });

    it('shows the photos step with the page photo tools, and leaves out parts not on the page', () => {
        document.body.innerHTML = '<button data-editor-tour="save"></button><button data-editor-tour="preview"></button>';
        const { result } = renderHook(() => useFeedEditTour({ enabled: true, sections: frameSections, coverFrame: false }), { wrapper });
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS));

        expect(result.current.photoTools).toEqual(['change', 'move', 'zoomIn', 'zoomOut']);
        // No Save my date text, no + row, no Themes button on this page.
        expect(result.current.tour.total).toBe(5);
    });

    it('lights Publish in place of Save when edit mode saves by itself', () => {
        document.body.innerHTML = '<div data-editor-tour="publish"></div>';
        const { result } = renderHook(() => useFeedEditTour({ enabled: true, sections: [], coverFrame: false, autosaves: true }), { wrapper });
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS));
        for (let step = 1; step < result.current.tour.total; step++) act(() => result.current.tour.next());
        expect(result.current.tour).toMatchObject({ isLast: true, step: { id: 'publish', target: '[data-editor-tour="publish"]' } });
    });

    it('stays closed once seen; the ? starts it again', () => {
        localStorage.setItem(FEED_TOUR_SEEN_KEY, '1');
        const { result } = renderHook(() => useFeedEditTour({ enabled: true, sections: [], coverFrame: false }), { wrapper });
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS * 2));
        expect(result.current.tour.isOpen).toBe(false);

        act(() => result.current.start?.());
        expect(result.current.tour.step?.id).toBe('welcome');
    });

    it('has no tour and no ? for an admin editing a theme', () => {
        const { result } = renderHook(() => useFeedEditTour({ enabled: false, sections: frameSections, coverFrame: false }), { wrapper });
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS * 2));
        expect(result.current.tour.isOpen).toBe(false);
        expect(result.current.start).toBeUndefined();
    });

    describe('the newer tools (KAN-343)', () => {
        beforeEach(() => {
            vi.useRealTimers();
            localStorage.setItem(FEED_TOUR_SEEN_KEY, '1');
            apiGet.mockReset();
        });

        it('names Space, Link button, the height bar and the ready-made texts when the event type has some', async () => {
            apiGet.mockResolvedValue([{ id: 't1', body: 'Με μεγάλη χαρά' }]);
            const { result } = renderHook(() => useFeedEditTour({ enabled: true, sections, coverFrame: false, look: true, eventType: 'WEDDING' }), {
                wrapper,
            });

            await waitFor(() => expect(result.current.extras.readyTexts).toBe(true));
            expect(result.current.extras).toEqual({ addElements: ['spacer', 'link'], heightBar: true, readyTexts: true, fontStyle: false });
            expect(apiGet).toHaveBeenCalledWith(expect.stringContaining('WEDDING'));
        });

        it('leaves the ready-made texts out when the event type has none', async () => {
            apiGet.mockResolvedValue([]);
            const { result } = renderHook(() => useFeedEditTour({ enabled: true, sections, coverFrame: false, look: true, eventType: 'WEDDING' }), {
                wrapper,
            });

            await waitFor(() => expect(apiGet).toHaveBeenCalled());
            expect(result.current.extras.readyTexts).toBe(false);
        });

        it('asks for no texts for an admin editing a theme, or a page without an invitation text', () => {
            renderHook(() => useFeedEditTour({ enabled: false, sections, coverFrame: false, look: true, eventType: 'WEDDING' }), { wrapper });
            renderHook(() => useFeedEditTour({ enabled: true, sections: frameSections, coverFrame: false, look: true, eventType: 'WEDDING' }), {
                wrapper,
            });
            expect(apiGet).not.toHaveBeenCalled();
        });

        it('names the font style on a Save my date design whose event type has pairings, and asks for none on No theme', async () => {
            apiGet.mockImplementation((path: string) => Promise.resolve(path.includes('typography') ? [{ id: 'p1' }] : []));
            const { result } = renderHook(
                () => useFeedEditTour({ enabled: true, sections: frameSections, coverFrame: false, eventType: 'WEDDING', onDesign: true }),
                { wrapper },
            );
            await waitFor(() => expect(result.current.extras.fontStyle).toBe(true));

            apiGet.mockClear();
            renderHook(() => useFeedEditTour({ enabled: true, sections: frameSections, coverFrame: false, eventType: 'WEDDING', onDesign: false }), {
                wrapper,
            });
            expect(apiGet).not.toHaveBeenCalledWith(expect.stringContaining('typography'));
        });

        it('leaves the font style out when the event type has no pairings', async () => {
            apiGet.mockResolvedValue([]);
            const { result } = renderHook(
                () => useFeedEditTour({ enabled: true, sections: frameSections, coverFrame: false, eventType: 'WEDDING', onDesign: true }),
                { wrapper },
            );
            await waitFor(() => expect(apiGet).toHaveBeenCalledWith(expect.stringContaining('typography')));
            expect(result.current.extras.fontStyle).toBe(false);
        });
    });
});
