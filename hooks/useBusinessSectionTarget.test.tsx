import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useBusinessSectionTarget } from './useBusinessSectionTarget';

const mocks = vi.hoisted(() => ({ section: null as string | null, replacePageUrl: vi.fn() }));

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(mocks.section ? `section=${mocks.section}` : '') }));
vi.mock('@/lib/overlayHistory', () => ({ replacePageUrl: mocks.replacePageUrl }));

describe('useBusinessSectionTarget', () => {
    const onArrive = vi.fn();

    beforeEach(() => {
        mocks.replacePageUrl.mockReset();
        onArrive.mockReset();
        window.history.replaceState(null, '', '/business?section=printPrices');
    });
    afterEach(cleanup);

    it('waits for the page, then opens print prices and drops the param', () => {
        mocks.section = 'printPrices';
        const { rerender } = renderHook((ready: boolean) => useBusinessSectionTarget(ready, onArrive), { initialProps: false });
        expect(onArrive).not.toHaveBeenCalled();

        rerender(true);
        expect(onArrive).toHaveBeenCalledWith('printPrices');
        expect(mocks.replacePageUrl).toHaveBeenCalledWith('/business');
        rerender(true);
        expect(onArrive).toHaveBeenCalledTimes(1);
    });

    it('ignores anything that is not a part of the page', () => {
        mocks.section = 'schedule';
        renderHook(() => useBusinessSectionTarget(true, onArrive));
        expect(onArrive).not.toHaveBeenCalled();
        expect(mocks.replacePageUrl).not.toHaveBeenCalled();
    });
});
