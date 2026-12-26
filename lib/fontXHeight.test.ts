import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { declaresWrongXHeight } from '@/lib/fontXHeight';

const FONT_SIZE = 14;
// What the font file says a lowercase letter's height is, what the browser draws, and the size rule on the text.
const font = { declared: 0.5, drawn: 0.5, sizeAdjust: '0.53' };
let text: HTMLElement;

beforeEach(() => {
    Object.assign(font, { declared: 0.5, drawn: 0.5, sizeAdjust: '0.53' });
    text = document.createElement('span');
    text.style.textIndent = '2px';
    document.body.append(text);
    // jsdom has no fonts: ex and the canvas answer from `font`.
    vi.spyOn(window, 'getComputedStyle').mockImplementation(
        () =>
            ({
                fontFamily: 'Junicode, sans-serif',
                fontWeight: '600',
                fontStyle: 'normal',
                fontSize: `${FONT_SIZE}px`,
                fontSizeAdjust: font.sizeAdjust,
                get textIndent() {
                    if (text.style.textIndent !== '100ex') return text.style.textIndent;
                    // ex follows font-size-adjust, so it shows the font file's own value only without it.
                    const ex = text.style.fontSizeAdjust === 'none' ? font.declared : 0.53;
                    return `${ex * FONT_SIZE * 100}px`;
                },
            }) as CSSStyleDeclaration,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => {
        const context = {
            font: '',
            measureText: () => ({ actualBoundingBoxAscent: font.drawn * parseFloat(/([\d.]+)px/.exec(context.font)?.[1] ?? '0') }),
        };
        return context;
    }) as never);
});

afterEach(() => {
    text.remove();
    vi.restoreAllMocks();
});

describe('declaresWrongXHeight', () => {
    // Measured in Chrome on 2026-12-26.
    it.each([
        ['Geist', 0.534, 0.535],
        ['GFSTheokritos', 0.546, 0.56],
        ['Georgia', 0.484, 0.485],
    ])('trusts %s', (_name, declared, drawn) => {
        Object.assign(font, { declared, drawn });
        expect(declaresWrongXHeight(text)).toBe(false);
    });

    it("doesn't trust Junicode, whose file gives a third of the real height", () => {
        Object.assign(font, { declared: 0.152, drawn: 0.435 });
        expect(declaresWrongXHeight(text)).toBe(true);
    });

    it("doesn't trust a font that gives far too much either", () => {
        Object.assign(font, { declared: 0.9, drawn: 0.5 });
        expect(declaresWrongXHeight(text)).toBe(true);
    });

    it('leaves the text as it was', () => {
        declaresWrongXHeight(text);
        expect(text.style.textIndent).toBe('2px');
        expect(text.style.fontSizeAdjust ?? '').toBe('');
    });

    it('has nothing to check without font-size-adjust', () => {
        Object.assign(font, { declared: 0.152, drawn: 0.435, sizeAdjust: 'none' });
        expect(declaresWrongXHeight(text)).toBe(false);
        font.sizeAdjust = undefined as never;
        expect(declaresWrongXHeight(text)).toBe(false);
    });

    it('trusts the font when the browser cannot measure it', () => {
        font.declared = 0.152;
        vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
        expect(declaresWrongXHeight(text)).toBe(false);
    });
});
