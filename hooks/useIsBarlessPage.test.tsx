import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useIsBarlessPage } from '@/hooks/useIsBarlessPage';

type EventState = { id: string; status: 'DRAFT' | 'ACTIVE'; deletedAt: string | null };

const mocks = vi.hoisted(() => ({ pathname: '', routeEventId: null as string | null, event: null as object | null }));

vi.mock('next/navigation', () => ({ usePathname: () => mocks.pathname }));
vi.mock('@/providers/EventProvider', () => ({ useActiveEvent: () => mocks.event, useRouteEventId: () => mocks.routeEventId }));

const draft: EventState = { id: 'e1', status: 'DRAFT', deletedAt: null };

function isBarless() {
    return renderHook(() => useIsBarlessPage()).result.current;
}

describe('useIsBarlessPage', () => {
    beforeEach(() => {
        mocks.pathname = '/events/e1/manage';
        mocks.routeEventId = 'e1';
        mocks.event = draft;
    });

    it("has no bar on a draft's page, which ends in its own pay bar", () => {
        expect(isBarless()).toBe(true);
    });

    it('keeps the bar once the event is live', () => {
        mocks.event = { ...draft, status: 'ACTIVE' };
        expect(isBarless()).toBe(false);
    });

    it('keeps the bar on a deleted draft, whose page has no pay bar and no way back of its own', () => {
        mocks.event = { ...draft, deletedAt: '2026-12-01T00:00:00Z' };
        expect(isBarless()).toBe(false);
    });

    it('keeps the bar outside the event, where a draft is only the last one visited', () => {
        mocks.pathname = '/business';
        mocks.routeEventId = null;
        expect(isBarless()).toBe(false);
    });

    it('has no bar on checkout and account pages, whatever the event', () => {
        mocks.event = { ...draft, status: 'ACTIVE' };
        mocks.pathname = '/events/e1/checkout/review';
        expect(isBarless()).toBe(true);
        mocks.event = null;
        mocks.routeEventId = null;
        mocks.pathname = '/home';
        expect(isBarless()).toBe(true);
    });
});
