import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useCreateEventStepNavigation } from '@/hooks/useCreateEventStepNavigation';
import { wizardDepth } from '@/lib/createEventWizardHistory';

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

afterEach(() => {
    window.history.replaceState(null, '', '/');
    vi.clearAllMocks();
});

describe('useCreateEventStepNavigation', () => {
    it('keeps the old flow on the router and /events/new', () => {
        const { result } = renderHook(() => useCreateEventStepNavigation('legacy', 'r1'));
        result.current.push('plan');
        result.current.replace('details');
        expect(router.push).toHaveBeenCalledWith('/events/new?step=plan&run=r1', { scroll: false });
        expect(router.replace).toHaveBeenCalledWith('/events/new?step=details&run=r1');
    });

    it('moves the wizard on the current URL without the router', () => {
        window.history.replaceState(null, '', '/el?create=1&type=baptism');
        const { result } = renderHook(() => useCreateEventStepNavigation('wizard', 'r1'));
        result.current.push('plan');
        expect(`${window.location.pathname}${window.location.search}`).toBe('/el?create=1&step=plan&run=r1');
        expect(wizardDepth()).toBe(1);
        result.current.replace('details');
        expect(window.location.search).toBe('?create=1&step=details&run=r1');
        expect(wizardDepth()).toBe(1);
        expect(router.push).not.toHaveBeenCalled();
    });

    // The saved answers hold them; left in the URL, a reload would put them back over a later choice.
    it("drops the link's own choices, keeping the page's params", () => {
        window.history.replaceState(null, '', '/el?src=ig&create=1&type=wedding&product=ALL&plan=P&option=o&code=C');
        const { result } = renderHook(() => useCreateEventStepNavigation('wizard', 'r1'));
        result.current.replace('plan');
        expect(window.location.search).toBe('?src=ig&create=1&step=plan&run=r1');
    });

    it('goes back one entry from a step the wizard pushed', () => {
        const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
        window.history.replaceState(null, '', '/el?create=1');
        const { result } = renderHook(() => useCreateEventStepNavigation('wizard', 'r1'));
        result.current.push('plan');
        result.current.back('type');
        expect(back).toHaveBeenCalledTimes(1);
        back.mockRestore();
    });

    it('replaces the step when the page was loaded on it', () => {
        window.history.replaceState(null, '', '/el?create=1&step=plan&run=r1');
        const { result } = renderHook(() => useCreateEventStepNavigation('wizard', 'r1'));
        result.current.back('type');
        expect(window.location.search).toBe('?create=1&step=type&run=r1');
    });
});
