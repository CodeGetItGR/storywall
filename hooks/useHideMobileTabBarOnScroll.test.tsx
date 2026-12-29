import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useHideMobileTabBarOnScroll } from './useHideMobileTabBarOnScroll';

const chrome = vi.hoisted(() => {
    const state = { hidden: false };
    return { state, actions: { hideMobileTabBar: () => void (state.hidden = true), showMobileTabBar: () => void (state.hidden = false) } };
});
vi.mock('@/providers/MobileChromeProvider', () => ({ useMobileChromeActions: () => chrome.actions }));

let main: HTMLElement;

function scrollTo(top: number) {
    act(() => {
        main.scrollTop = top;
        main.dispatchEvent(new Event('scroll'));
    });
}

// Owner, 2026-12-27: the phone bar keeps hiding while the page scrolls down.
describe('useHideMobileTabBarOnScroll', () => {
    beforeEach(() => {
        chrome.state.hidden = false;
        main = document.body.appendChild(document.createElement('main'));
        // A page that scrolls down to 1000.
        Object.defineProperties(main, { scrollHeight: { value: 1600 }, clientHeight: { value: 600 } });
    });
    afterEach(() => {
        cleanup();
        main.remove();
    });

    it('hides the bar on the way down, and shows it on the way up and at the top', () => {
        renderHook(() => useHideMobileTabBarOnScroll(true));
        scrollTo(200);
        expect(chrome.state.hidden).toBe(true);
        scrollTo(150);
        expect(chrome.state.hidden).toBe(false);
        scrollTo(300);
        expect(chrome.state.hidden).toBe(true);
        scrollTo(0);
        expect(chrome.state.hidden).toBe(false);
    });

    // iPhones scroll past the end and spring back, which is not the viewer going up.
    it('stays hidden while the page springs back at its end', () => {
        renderHook(() => useHideMobileTabBarOnScroll(true));
        scrollTo(1000);
        scrollTo(1040);
        scrollTo(1015);
        scrollTo(1000);
        expect(chrome.state.hidden).toBe(true);
        scrollTo(990);
        expect(chrome.state.hidden).toBe(false);
    });

    it('shows the bar again when the page changes under it, like after editing', () => {
        const { rerender } = renderHook(({ active }) => useHideMobileTabBarOnScroll(active), { initialProps: { active: true } });
        scrollTo(200);
        rerender({ active: false });
        expect(chrome.state.hidden).toBe(false);
    });

    it('shows the bar when the page closes', () => {
        const { unmount } = renderHook(() => useHideMobileTabBarOnScroll(true));
        scrollTo(200);
        unmount();
        expect(chrome.state.hidden).toBe(false);
    });
});
