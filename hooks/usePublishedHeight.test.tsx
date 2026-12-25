import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePublishedHeight } from '@/hooks/usePublishedHeight';

const observed = vi.hoisted(() => ({ resize: null as (() => void) | null, height: 69 }));

function Bar() {
    return <div ref={usePublishedHeight('--test-bar-h')} />;
}

const published = () => document.documentElement.style.getPropertyValue('--test-bar-h');

describe('usePublishedHeight', () => {
    beforeEach(() => {
        observed.height = 69;
        vi.stubGlobal(
            'ResizeObserver',
            class {
                constructor(callback: () => void) {
                    observed.resize = callback;
                }
                observe() {}
                disconnect() {
                    observed.resize = null;
                }
            },
        );
        vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => observed.height);
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("tells the page the element's height, and again when it grows", () => {
        render(<Bar />);
        expect(published()).toBe('69px');
        observed.height = 109;
        act(() => observed.resize?.());
        expect(published()).toBe('109px');
    });

    it('takes it back when the element goes away', () => {
        render(<Bar />).unmount();
        expect(published()).toBe('');
        expect(observed.resize).toBeNull();
    });
});
