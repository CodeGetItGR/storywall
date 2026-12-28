import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { circusEvent } from '@/components/designs/feed/designedFeedData';
import { useDesignCurtain } from '@/hooks/useDesignCurtain';
import { EventContext, type EventContextValue } from '@/providers/EventProvider';

// Who gets a design's curtain, and how often. The event is on 9 May 2027 in Athens.

type Input = Parameters<typeof useDesignCurtain>[0];
let next = 0;
// An event of its own for each test: what a device has seen is kept for the whole visit.
const newEvent = () => circusEvent({ id: `evt-${next++}` });

function curtain({ design = {}, isLoading = false, ...input }: Partial<Omit<Input, 'design'>> & { design?: Partial<Input['design']>; isLoading?: boolean } = {}) {
    const viewer = { value: { isLoading } as EventContextValue };
    const wrapper = ({ children }: { children: ReactNode }) => <EventContext.Provider value={viewer.value}>{children}</EventContext.Provider>;
    const whole = { design: { event: newEvent(), asHost: false, isPreview: false, ...design }, hasCurtain: true, still: false, ...input };
    const hook = renderHook((props: Input) => useDesignCurtain(props), { wrapper, initialProps: whole });
    const now = () => ({ shows: !hook.result.current.isOver, pageWaits: hook.result.current.isWaiting });
    return { ...hook, now, viewer, whole };
}
const [SHOWN, NONE] = [{ shows: true, pageWaits: true }, { shows: false, pageWaits: false }];

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime('2027-04-01T10:00:00Z');
});
afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
    vi.useRealTimers();
});

describe('useDesignCurtain', () => {
    it('stands before the page until the guest opens it, and never again on this device', () => {
        const event = newEvent();
        const first = curtain({ design: { event } });
        expect(first.now()).toEqual(SHOWN);
        act(() => first.result.current.open());
        // On its way out, with the page coming in behind it.
        expect(first.now()).toEqual({ shows: true, pageWaits: false });
        act(() => first.result.current.end());
        expect(first.now()).toEqual(NONE);
        expect(curtain({ design: { event } }).now()).toEqual(NONE);
        // Another event's is still to come.
        expect(curtain().now()).toEqual(SHOWN);
    });

    it('is there again for a guest who left without opening it', () => {
        const event = newEvent();
        curtain({ design: { event } }).unmount();
        expect(curtain({ design: { event } }).now()).toEqual(SHOWN);
    });

    it.each<[string, Parameters<typeof curtain>[0]]>([
        ['a design without one', { hasCurtain: false }],
        ['a host', { design: { asHost: true } }],
        ['a preview', { design: { isPreview: true } }],
        ['movement off', { still: true }],
        ['a link to one part of the page', { isLinked: true }],
    ])('is left out for %s', (_, input) => {
        expect(curtain(input).now()).toEqual(NONE);
    });

    it("plays up to the end of the event's day, by the event's own clock", () => {
        // 23:30 in Athens, then half past midnight.
        vi.setSystemTime('2027-05-09T20:30:00Z');
        expect(curtain().now()).toEqual(SHOWN);
        vi.setSystemTime('2027-05-09T21:30:00Z');
        expect(curtain().now()).toEqual(NONE);
    });

    it('plays for an event without a date', () => {
        const event = circusEvent({ id: 'undated', sessions: [], schedule: { ...circusEvent().schedule, startAt: null, endAt: null } });
        expect(curtain({ design: { event } }).now()).toEqual(SHOWN);
    });

    it("holds the page still until the viewer's role is here, and then decides", () => {
        const { now, viewer, rerender, whole } = curtain({ isLoading: true });
        expect(now()).toEqual({ shows: false, pageWaits: true });
        viewer.value = { isLoading: false } as EventContextValue;
        rerender({ ...whole });
        expect(now()).toEqual(SHOWN);
    });

    it('lets the page in when the viewer turns out to be a host', () => {
        const { now, viewer, rerender, whole } = curtain({ isLoading: true });
        viewer.value = { isLoading: false } as EventContextValue;
        rerender({ ...whole, design: { ...whole.design, asHost: true } });
        expect(now()).toEqual(NONE);
    });

    it('is one curtain for the signed-out page and the page after joining', () => {
        const event = newEvent();
        const signedOut = curtain({ design: { event: circusEvent({ id: 'public-token' }) }, seenAs: event.id });
        act(() => signedOut.result.current.open());
        expect(curtain({ design: { event } }).now()).toEqual(NONE);
    });

    it('remembers for this visit where the browser keeps nothing', () => {
        const blocked = () => {
            throw new Error('blocked');
        };
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
        const event = newEvent();
        const first = curtain({ design: { event } });
        expect(first.now()).toEqual(SHOWN);
        act(() => first.result.current.open());
        expect(curtain({ design: { event } }).now()).toEqual(NONE);
    });
});
