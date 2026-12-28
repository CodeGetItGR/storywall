import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { circusEvent } from '@/components/designs/feed/designedFeedData';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import { useCurtainInFront } from '@/hooks/useCurtainInFront';
import { useDesignCurtain } from '@/hooks/useDesignCurtain';
import type { FeedTopDesign } from '@/hooks/useFeedTop';
import { giveUpCurtain } from '@/lib/designs/curtainSeen';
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
function inFront(design: FeedTopDesign | null, { isLinked = false, isLoading = false } = {}) {
    const viewer = { value: { isLoading } as EventContextValue };
    const wrapper = ({ children }: { children: ReactNode }) => <EventContext.Provider value={viewer.value}>{children}</EventContext.Provider>;
    const hook = renderHook((shown: FeedTopDesign | null) => useCurtainInFront(shown, isLinked), { wrapper, initialProps: design });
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
        rerender({ ...design, asHost: true });
        expect(result.current).toBe(false);
    });

    it("lets go when the design can't be drawn", () => {
        const design = saved();
        const { result } = inFront(design);
        act(() => giveUpCurtain(design.event.id));
        expect(result.current).toBe(false);
    });
});
