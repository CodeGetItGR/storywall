import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { circusEvent } from '@/components/designs/feed/designedFeedData';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import { useCurtainInFront } from '@/hooks/useCurtainInFront';
import { useDesignCurtain } from '@/hooks/useDesignCurtain';
import type { FeedTopDesign, FeedTopView } from '@/hooks/useFeedTop';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { giveUpCurtain, markCurtainSeen } from '@/lib/designs/curtainSeen';
import { EventContext, type EventContextValue } from '@/providers/EventProvider';

// What the page knows of the curtain its design brings. The event is on 9 May 2027 in Athens.

let next = 0;
const { opening, ...bare } = keptDesign.pack!;
const saved = (over: Partial<FeedTopDesign> = {}): FeedTopDesign => ({
    slug: 'circus',
    pack: { ...bare, opening },
    urls: {},
    event: circusEvent({ id: `evt-front-${next++}` }),
    asHost: false,
    signedOut: false,
    isPreview: false,
    ...over,
});
// isLoading: the viewer's role isn't here yet. isLayoutLoading: nor is the saved layout.
type Knows = { event?: EventDetailResponseDto; isLinked?: boolean; isLoading?: boolean; isHost?: boolean; isLayoutLoading?: boolean };
function inFront(design: FeedTopDesign | null, { event, isLinked = false, isLoading = false, isHost = false, isLayoutLoading = false }: Knows = {}) {
    const viewer = { value: { isLoading, isHost } as EventContextValue };
    const shown = event ?? design?.event ?? circusEvent({ id: `evt-front-${next++}` });
    const wrapper = ({ children }: { children: ReactNode }) => <EventContext.Provider value={viewer.value}>{children}</EventContext.Provider>;
    const initialProps: Pick<FeedTopView, 'design' | 'isLoading'> = { design, isLoading: isLayoutLoading };
    const hook = renderHook((top: typeof initialProps) => useCurtainInFront(shown, top, isLinked), { wrapper, initialProps });
    return { ...hook, viewer };
}

beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    vi.useFakeTimers();
    vi.setSystemTime('2027-04-01T10:00:00Z');
});
afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe('useCurtainInFront', () => {
    it('is so from the start until the curtain has left, not only until the tap', () => {
        const design = saved();
        const page = inFront(design);
        expect(page.result.current).toBe(true);
        const curtain = renderHook(() => useDesignCurtain({ design, hasCurtain: true, still: false }), {
            wrapper: ({ children }) => <EventContext.Provider value={{ isLoading: false } as EventContextValue}>{children}</EventContext.Provider>,
        });
        act(() => curtain.result.current.open());
        expect(page.result.current).toBe(true);
        act(() => curtain.result.current.end());
        expect(page.result.current).toBe(false);
        expect(inFront(design).result.current).toBe(false);
    });

    it('is over when the guest leaves the page while it opens', () => {
        const design = saved();
        const page = inFront(design);
        const curtain = renderHook(() => useDesignCurtain({ design, hasCurtain: true, still: false }), {
            wrapper: ({ children }) => <EventContext.Provider value={{ isLoading: false } as EventContextValue}>{children}</EventContext.Provider>,
        });
        act(() => curtain.result.current.open());
        act(() => curtain.unmount());
        expect(page.result.current).toBe(false);
    });

    it.each<[string, FeedTopDesign | null, { isLinked: boolean }?]>([
        ['another theme', null],
        ['a design without one', saved({ pack: bare })],
        ['a host', saved({ asHost: true })],
        ['a link to one part of the page', saved(), { isLinked: true }],
    ])('is never so for %s', (_, design, more) => {
        expect(inFront(design, more).result.current).toBe(false);
    });

    it("waits for the viewer's role", () => {
        const design = saved();
        const { result, viewer, rerender } = inFront(design, { isLoading: true });
        expect(result.current).toBe(true);
        viewer.value = { isLoading: false } as EventContextValue;
        rerender({ design: { ...design, asHost: true }, isLoading: false });
        expect(result.current).toBe(false);
    });

    // A guest who comes from another page of the app: the layout can bring any theme.
    it('waits for the saved layout', () => {
        const design = saved();
        const { result, rerender } = inFront(null, { event: design.event, isLayoutLoading: true });
        expect(result.current).toBe(true);
        rerender({ design, isLoading: false });
        expect(result.current).toBe(true);
        rerender({ design: null, isLoading: false });
        expect(result.current).toBe(false);
    });

    it.each<[string, Knows]>([
        ['a host', { isHost: true }],
        ['a link to one part of the page', { isLinked: true }],
        [
            'an event whose day has passed',
            {
                event: circusEvent({
                    id: 'evt-front-over',
                    schedule: { ...circusEvent().schedule, startAt: '2027-03-01T10:00:00Z', endAt: null },
                    sessions: [],
                }),
            },
        ],
    ])('waits for no layout for %s', (_, more) => {
        expect(inFront(null, { ...more, isLayoutLoading: true }).result.current).toBe(false);
    });

    it('waits for no layout once this device has seen the curtain', () => {
        const { event } = saved();
        markCurtainSeen(event.id);
        expect(inFront(null, { event, isLayoutLoading: true }).result.current).toBe(false);
    });

    it("lets go when the design can't be drawn", () => {
        const design = saved();
        const { result } = inFront(design);
        act(() => giveUpCurtain(design.event.id));
        expect(result.current).toBe(false);
    });
});
