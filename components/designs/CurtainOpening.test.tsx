import { readFileSync } from 'node:fs';

import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ComponentProps } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CurtainOpening } from '@/components/designs/CurtainOpening';

const TITLE = 'Ευάγγελος';
const LINE = 'Κυρίες, κύριοι και παιδιά…';
const HINT = 'Πατήστε για να ανοίξετε';
const SKIP = 'Παράλειψη';

// The pictures the browser was asked for: a test says when each has come, or that it can't.
let asked: { src: string; onload: () => void; onerror: () => void }[] = [];
const [onOpen, onEnd] = [vi.fn(), vi.fn()];
beforeEach(() => {
    vi.useFakeTimers();
    asked = [];
    vi.stubGlobal(
        'Image',
        class {
            onload = () => {};
            onerror = () => {};
            src = '';
            constructor() {
                asked.push(this);
            }
        },
    );
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    document.head.replaceChildren();
});

const draw = (props: Partial<ComponentProps<typeof CurtainOpening>> = {}) =>
    render(
        <CurtainOpening
            curtain="/curtain.webp"
            trim="/flags.webp"
            lang="el"
            title={TITLE}
            text={LINE}
            hint={HINT}
            skip={SKIP}
            still={false}
            {...{ onOpen, onEnd }}
            {...props}
        />,
    );
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
async function ready() {
    for (const picture of asked) picture.onload();
    await wait(0);
}
const dialog = () => document.querySelector('dialog')!;
const curtain = () => screen.queryByRole('button', { name: `${LINE} ${HINT}` });
const calls = () => [onOpen.mock.calls.length, onEnd.mock.calls.length];

describe('the curtain', () => {
    it('is the browser’s own modal from the start, and is there once all its pictures are', async () => {
        draw();
        expect(dialog().open).toBe(true);
        expect(asked.map(({ src }) => src)).toEqual(['/curtain.webp', '/flags.webp']);
        asked[0].onload();
        await wait(0);
        expect(screen.queryAllByRole('button')).toEqual([]);
        await ready();
        expect(curtain()).toHaveFocus();
        expect(screen.getByRole('button', { name: SKIP })).toBeTruthy();
        // Its line is the button's: as the dialog's name too, it would be read twice.
        expect(screen.getByRole('dialog', { name: TITLE })).toHaveAttribute('lang', 'el');
        await wait(60_000);
        expect(calls()).toEqual([0, 0]);
    });

    it('isn’t there without scripts', () => {
        document.body.innerHTML = renderToString(
            <CurtainOpening
                curtain="/curtain.webp"
                lang="el"
                title={TITLE}
                text={LINE}
                hint={HINT}
                skip={SKIP}
                still={false}
                {...{ onOpen, onEnd }}
            />,
        );
        expect(dialog().open).toBe(false);
        expect(dialog()).toBeEmptyDOMElement();
        document.body.innerHTML = '';
    });

    it('needs no trim and no line', async () => {
        draw({ trim: undefined, text: undefined });
        expect(asked).toHaveLength(1);
        await ready();
        expect(screen.getByRole('button', { name: HINT })).toBeTruthy();
        expect(document.querySelector('.dz_curtain-trim')).toBeNull();
    });

    it('opens on a tap, tells the page at once, and is over when it has moved away', async () => {
        draw();
        await ready();
        act(() => curtain()!.click());
        expect(calls()).toEqual([1, 0]);
        await wait(1690);
        expect(calls()).toEqual([1, 0]);
        // A second tap changes nothing.
        act(() => curtain()!.click());
        await wait(10);
        expect(calls()).toEqual([1, 1]);
        await wait(5000);
        expect(calls()).toEqual([1, 1]);
    });

    it.each(['{Enter}', ' '])('opens with the key "%s"', async (key) => {
        draw();
        await ready();
        vi.useRealTimers();
        await userEvent.keyboard(key);
        expect(calls()).toEqual([1, 0]);
    });

    it('ends at once with Skip', async () => {
        draw();
        await ready();
        act(() => screen.getByRole('button', { name: SKIP }).click());
        expect(calls()).toEqual([1, 1]);
    });

    // The browser closes its modal by itself: with Escape, and with the phone's Back on Android.
    it.each([
        ['closed', 0],
        ['opening', 500],
    ])('ends at once when the browser closes it while it is %s', async (stage, ms) => {
        draw();
        await ready();
        if (stage === 'opening') act(() => curtain()!.click());
        await wait(ms);
        act(() => dialog().close());
        expect(calls()).toEqual([1, 1]);
        await wait(5000);
        expect(calls()).toEqual([1, 1]);
    });

    it('is left out when its pictures take over two seconds', async () => {
        draw();
        asked[0].onload();
        await wait(1990);
        expect(calls()).toEqual([0, 0]);
        await wait(10);
        expect(calls()).toEqual([1, 1]);
        await ready();
        expect(screen.queryAllByRole('button')).toEqual([]);
        expect(calls()).toEqual([1, 1]);
    });

    it('is left out when a picture can’t be had', async () => {
        draw();
        asked[1].onerror();
        await wait(0);
        expect(calls()).toEqual([1, 1]);
    });

    it('keeps the page behind it from scrolling until the tap, and opens onto its top', async () => {
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
        draw();
        await ready();
        expect(document.body.style.overflow).toBe('hidden');
        expect(scrollTo).not.toHaveBeenCalled();
        act(() => curtain()!.click());
        expect(document.body.style.overflow).toBe('');
        expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    });

    // Or the curtain and the cover would jump to the side at the tap, when the scrollbar is back.
    it.each([
        ['keeps the room of a scrollbar that takes some', 1009, 'stable'],
        ['keeps none for one that lies over the page', 1024, ''],
    ])('%s', async (_, clientWidth, kept) => {
        vi.stubGlobal('innerWidth', 1024);
        const width = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(clientWidth);
        const { unmount } = draw();
        await ready();
        const { style } = document.documentElement;
        expect(style.scrollbarGutter ?? '').toBe(kept);
        act(() => curtain()!.click());
        expect(style.scrollbarGutter ?? '').toBe(kept);
        unmount();
        expect(style.scrollbarGutter ?? '').toBe('');
        width.mockRestore();
    });

    it('fades and doesn’t slide with movement off', async () => {
        document.head.appendChild(document.createElement('style')).textContent = readFileSync('components/designs/design.css', 'utf8');
        const half = () => getComputedStyle(document.querySelector('.dz_curtain-half')!).transform;
        draw({ dust: true });
        await ready();
        act(() => curtain()!.click());
        expect(half()).toBe('translateX(-103%)');
        cleanup();
        vi.clearAllMocks();
        asked = [];
        draw({ still: true, dust: true });
        await ready();
        expect(getComputedStyle(document.querySelector('.dz_dust')!).display).toBe('none');
        act(() => curtain()!.click());
        expect(half()).toBe('none');
        expect(getComputedStyle(dialog()).opacity).toBe('0');
        await wait(390);
        expect(calls()).toEqual([1, 0]);
        await wait(10);
        expect(calls()).toEqual([1, 1]);
    });

    // On a phone the hover stays after the tap, and the page would show through the cloth while it opens.
    it('stays solid under a finger or a mouse', async () => {
        draw();
        await ready();
        const rules = [...readFileSync('app/globals.css', 'utf8').matchAll(/^(button[^{]*?)\s*\{/gm)].map(([, selector]) => selector);
        expect(rules.length).toBeGreaterThan(1);
        for (const button of screen.getAllByRole('button'))
            expect(rules.filter((selector) => button.matches(selector.replace(':hover', '')))).toEqual([]);
    });

    it('has the specks of the cover behind it, when that has some', async () => {
        draw();
        await ready();
        expect(document.querySelector('.dz_dust')).toBeNull();
        cleanup();
        asked = [];
        draw({ dust: true });
        await ready();
        expect(document.querySelectorAll('.dz_dust i')).toHaveLength(20);
    });
});
