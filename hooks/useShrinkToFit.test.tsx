import { cleanup, render } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { useShrinkToFit } from '@/hooks/useShrinkToFit';

const CSS_SIZE = 14;
const MIN = 10;

let boxWidth = 150;
let widthPerPx = 10;
let notifyResize = () => {};
let notifyFonts = () => {};
const originals = ['clientWidth', 'scrollWidth'].map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const);
const originalObserver = globalThis.ResizeObserver;

// jsdom has no layout: a line is as wide as its font size makes it.
beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => boxWidth });
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
        configurable: true,
        get(this: HTMLElement) {
            return Math.max(boxWidth, (parseFloat(this.style.fontSize) || CSS_SIZE) * widthPerPx);
        },
    });
    globalThis.ResizeObserver = class {
        constructor(callback: () => void) {
            notifyResize = callback;
        }
        observe() {}
        unobserve() {}
        disconnect() {}
    } as unknown as typeof ResizeObserver;
    Object.defineProperty(document, 'fonts', {
        configurable: true,
        value: {
            addEventListener: (_type: string, listener: () => void) => {
                notifyFonts = listener;
            },
            removeEventListener: () => {
                notifyFonts = () => {};
            },
        },
    });
});

afterAll(() => {
    for (const [name, descriptor] of originals) {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
        else Reflect.deleteProperty(HTMLElement.prototype, name);
    }
    globalThis.ResizeObserver = originalObserver;
    Reflect.deleteProperty(document, 'fonts');
});

beforeEach(() => {
    boxWidth = 150;
    widthPerPx = 10;
});

afterEach(cleanup);

function Title({ text }: { text: string }) {
    const ref = useShrinkToFit<HTMLSpanElement>(text, MIN);
    return (
        <span>
            <span ref={ref} data-testid="title" style={{ fontSize: '' }}>
                {text}
            </span>
        </span>
    );
}

const sizeOf = (element: HTMLElement) => parseFloat(element.style.fontSize) || CSS_SIZE;

describe('useShrinkToFit', () => {
    it('leaves a line that fits alone', () => {
        const { getByTestId } = render(<Title text="Μαρία" />);
        expect(getByTestId('title').style.fontSize).toBe('');
    });

    it('makes a longer line just small enough to fit', () => {
        widthPerPx = 12;
        const { getByTestId } = render(<Title text="Μαρία & Γιάννης" />);
        expect(sizeOf(getByTestId('title'))).toBe(12.5);
    });

    it('stops at the smallest size', () => {
        widthPerPx = 40;
        const { getByTestId } = render(<Title text="A very long title" />);
        expect(sizeOf(getByTestId('title'))).toBe(MIN);
    });

    it('fits again once the font loads, and once the box gets wider', () => {
        const { getByTestId } = render(<Title text="Μαρία & Γιάννης" />);
        widthPerPx = 12;
        notifyFonts();
        expect(sizeOf(getByTestId('title'))).toBe(12.5);

        boxWidth = 300;
        notifyResize();
        expect(getByTestId('title').style.fontSize).toBe('');
    });

    it('fits again when the text changes', () => {
        const { getByTestId, rerender } = render(<Title text="Μαρία" />);
        widthPerPx = 12;
        rerender(<Title text="Μαρία & Γιάννης" />);
        expect(sizeOf(getByTestId('title'))).toBe(12.5);
    });
});
