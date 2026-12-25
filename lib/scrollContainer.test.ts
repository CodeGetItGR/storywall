// lib/scrollContainer.test.ts
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { appScrollTop, restoreAppScroll, scrollAppTo, scrollAppToTop } from '@/lib/scrollContainer';

afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
});

describe('scrollAppTo', () => {
    it('jumps there, whichever of the two scrolls', () => {
        const main = document.createElement('main');
        document.body.append(main);
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

        scrollAppTo(320);

        expect(main.scrollTop).toBe(320);
        expect(appScrollTop()).toBe(320);
        expect(scrollTo).toHaveBeenCalledWith({ top: 320, behavior: 'instant' });
    });
});

describe('scrollAppToTop', () => {
    // The app shell scrolls its <main>, not the window, so both go back to the top.
    it('resets the main scroll area and the window', () => {
        const main = document.createElement('main');
        document.body.append(main);
        let scrollTop = 400;
        Object.defineProperty(main, 'scrollTop', { get: () => scrollTop, set: (value: number) => (scrollTop = value), configurable: true });
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

        scrollAppToTop();

        expect(scrollTop).toBe(0);
        expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    });

    it('still resets the window when there is no main', () => {
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
        scrollAppToTop();
        expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    });
});

describe('restoreAppScroll', () => {
    // A page whose height arrives a few frames after it is drawn.
    function shortPage() {
        const main = document.createElement('main');
        let top = 0;
        const page = { max: 500, main };
        Object.defineProperty(main, 'scrollTop', { get: () => top, set: (value: number) => (top = Math.min(value, page.max)) });
        document.body.append(main);
        vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
        onTestFinished(() => main.remove());
        return page;
    }
    const frames = () => new Promise((resolve) => setTimeout(resolve, 80));

    it('tries again until the page is tall enough for the place', async () => {
        const page = shortPage();
        restoreAppScroll(640);
        expect(page.main.scrollTop).toBe(500);
        page.max = 900;
        await frames();
        expect(page.main.scrollTop).toBe(640);
    });

    // The browser moves along with what is on the screen when something above it grows.
    it('comes back once more when a picture above the place loads late', async () => {
        const page = shortPage();
        page.max = 2000;
        Object.defineProperty(page.main, 'scrollHeight', { get: () => page.max });
        restoreAppScroll(640);
        await frames();
        page.max = 2194;
        page.main.scrollTop = 834;
        await frames();
        expect(page.main.scrollTop).toBe(640);
    });

    it.each(['wheel', 'touchstart', 'pointerdown', 'keydown'])('leaves the place to the host after a %s', async (type) => {
        const page = shortPage();
        restoreAppScroll(640);
        window.dispatchEvent(new Event(type));
        page.max = 900;
        await frames();
        expect(page.main.scrollTop).toBe(500);
    });
});
