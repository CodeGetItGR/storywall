import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useTrialVisit } from '@/hooks/useTrialVisit';
import { replacePageUrl } from '@/lib/overlayHistory';

const page = vi.hoisted(() => ({ pathname: '/try', search: 'design=olive', refreshing: false }));
vi.mock('next/navigation', () => ({ usePathname: () => page.pathname, useSearchParams: () => new URLSearchParams(page.search) }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isRefreshingSession: page.refreshing }) }));
// As Next: the hooks follow the address.
vi.mock('@/lib/overlayHistory', () => ({
    replacePageUrl: vi.fn((url: string) => {
        [page.pathname, page.search = ''] = url.split('?');
    }),
}));

const goTo = (pathname: string, search = '') => Object.assign(page, { pathname, search });

beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(page, { pathname: '/try', search: 'design=olive&lang=el', refreshing: false });
});

describe('useTrialVisit', () => {
    it('reads the design, or the invitation of the address', () => {
        const { result, rerender } = renderHook(() => useTrialVisit());
        expect(result.current).toMatchObject({ id: null, design: 'olive' });
        goTo('/try/t-9');
        rerender();
        expect(result.current).toMatchObject({ id: 't-9', design: null });
    });

    it('stays the same visit when the invitation it started gets its address', () => {
        const { result, rerender } = renderHook(() => useTrialVisit());
        const { visit } = result.current;
        act(() => result.current.adopt('t-1'));
        expect(replacePageUrl).toHaveBeenCalledExactlyOnceWith('/try/t-1');
        rerender();
        expect(result.current).toMatchObject({ visit, id: 't-1' });
    });

    it('waits for a sign-in to settle before it changes the address', () => {
        page.refreshing = true;
        const { result, rerender } = renderHook(() => useTrialVisit());
        act(() => result.current.adopt('t-1'));
        expect(replacePageUrl).not.toHaveBeenCalled();
        expect(result.current.id).toBe('t-1');
        page.refreshing = false;
        rerender();
        expect(replacePageUrl).toHaveBeenCalledOnce();
    });

    it('is another visit on another design or another invitation', () => {
        const { result, rerender } = renderHook(() => useTrialVisit());
        act(() => result.current.adopt('t-1'));
        rerender();
        const { visit } = result.current;
        goTo('/try', 'design=sea');
        rerender();
        expect(result.current.visit).not.toBe(visit);
        expect(result.current).toMatchObject({ id: null, design: 'sea' });
        expect(replacePageUrl).toHaveBeenCalledOnce();
    });
});
