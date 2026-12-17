import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedEditTour } from '@/hooks/useFeedEditTour';
import { FEED_TOUR_SEEN_KEY } from '@/lib/feedEditTour';
import { EDITOR_TOUR_DELAY_MS, EDITOR_TOUR_SEEN_KEY } from '@/lib/invitation/editorTour';
import { sampleDraftDocument } from '@/lib/invitation/sampleDraft';

const frameSections = sampleDraftDocument().sections.filter((section) => section.type === 'photoFrame');

describe('useFeedEditTour', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        localStorage.removeItem(FEED_TOUR_SEEN_KEY);
        localStorage.removeItem(EDITOR_TOUR_SEEN_KEY);
        document.body.innerHTML = '';
    });
    afterEach(() => vi.useRealTimers());

    it('opens by itself the first time, apart from the Save my date tour', () => {
        const { result } = renderHook(() => useFeedEditTour({ enabled: true, sections: frameSections, coverFrame: false }));
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS));

        expect(result.current.tour.step?.id).toBe('welcome');
        expect(localStorage.getItem(FEED_TOUR_SEEN_KEY)).toBe('1');
        expect(localStorage.getItem(EDITOR_TOUR_SEEN_KEY)).toBeNull();
    });

    it('shows the photos step with the page photo tools, and leaves out parts not on the page', () => {
        document.body.innerHTML = '<button data-editor-tour="save"></button><button data-editor-tour="preview"></button>';
        const { result } = renderHook(() => useFeedEditTour({ enabled: true, sections: frameSections, coverFrame: false }));
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS));

        expect(result.current.photoTools).toEqual(['change', 'move', 'zoomIn', 'zoomOut']);
        // No Save my date text, no + row, no Themes button on this page.
        expect(result.current.tour.total).toBe(5);
    });

    it('stays closed once seen; the ? starts it again', () => {
        localStorage.setItem(FEED_TOUR_SEEN_KEY, '1');
        const { result } = renderHook(() => useFeedEditTour({ enabled: true, sections: [], coverFrame: false }));
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS * 2));
        expect(result.current.tour.isOpen).toBe(false);

        act(() => result.current.start?.());
        expect(result.current.tour.step?.id).toBe('welcome');
    });

    it('has no tour and no ? for an admin editing a theme', () => {
        const { result } = renderHook(() => useFeedEditTour({ enabled: false, sections: frameSections, coverFrame: false }));
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS * 2));
        expect(result.current.tour.isOpen).toBe(false);
        expect(result.current.start).toBeUndefined();
    });
});
