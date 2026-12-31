import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAdminLeaveGuard } from '@/hooks/useAdminLeaveGuard';
import { trackHistoryTraversals } from '@/lib/testing/historyTraversal';

describe('useAdminLeaveGuard, with Back', () => {
    // What a section of the console sees. Added first and early, as Chrome runs them in the order they were added.
    const seen: string[] = [];
    const section = () => seen.push(window.location.hash);
    let history: ReturnType<typeof trackHistoryTraversals>;

    beforeEach(() => {
        seen.length = 0;
        window.history.pushState(null, '', '#event-types');
        window.history.pushState(null, '', '#event-types/WEDDING/prices');
        window.addEventListener('hashchange', section, { capture: true });
        history = trackHistoryTraversals();
    });

    afterEach(() => {
        cleanup();
        history.stop();
        window.removeEventListener('hashchange', section, { capture: true });
    });

    async function goBack() {
        await act(async () => {
            window.history.back();
            await history.settled();
        });
    }

    it('asks before any section hears of it, and stays', async () => {
        const drop = vi.fn();
        const { result } = renderHook(() => useAdminLeaveGuard(true, drop));
        await goBack();
        expect(result.current.isAsking).toBe(true);
        expect(window.location.hash).toBe('#event-types/WEDDING/prices');
        expect(seen).not.toContain('#event-types');
        act(() => result.current.stay());
        expect(result.current.isAsking).toBe(false);
        expect(drop).not.toHaveBeenCalled();
        // And again, the next time.
        await goBack();
        expect(result.current.isAsking).toBe(true);
    });

    it('goes where Back wanted once the changes are dropped', async () => {
        const drop = vi.fn();
        const { result, rerender } = renderHook(({ hasChanges }) => useAdminLeaveGuard(hasChanges, drop), {
            initialProps: { hasChanges: true },
        });
        await goBack();
        act(() => result.current.leave());
        expect(drop).toHaveBeenCalledOnce();
        rerender({ hasChanges: false });
        expect(window.location.hash).toBe('#event-types');
        expect(seen.at(-1)).toBe('#event-types');
    });

    it('goes back at once with nothing to lose', async () => {
        const { result } = renderHook(() => useAdminLeaveGuard(false, vi.fn()));
        await goBack();
        expect(result.current.isAsking).toBe(false);
        expect(window.location.hash).toBe('#event-types');
    });
});
