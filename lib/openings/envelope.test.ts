import { describe, expect, it } from 'vitest';

import { cardAt, cardCut, envelopeLayout, envelopeTimeline } from '@/lib/openings/envelope';
import { TITLE_LINE } from '@/lib/openings/titleSize';

const PHONE = { width: 390, height: 844 };
const COMPUTER = { width: 1440, height: 900 };

describe('envelopeLayout', () => {
    it('fills a phone', () => {
        expect(envelopeLayout(PHONE)).toMatchObject({ wide: false, envelope: { left: 0, top: 0, width: 390, height: 844 } });
    });

    it('stands upright on a computer, with room for the open flap', () => {
        const { envelope, flap, wide } = envelopeLayout(COMPUTER);
        expect(wide).toBe(true);
        expect(envelope.height).toBeGreaterThan(envelope.width);
        expect(envelope.top - flap).toBeGreaterThan(0);
    });

    it.each([COMPUTER, { width: 844, height: 390 }, { width: 780, height: 360 }, { width: 932, height: 430 }])(
        'puts the hint under the envelope, inside a $width x $height screen',
        (screen) => {
            const { envelope, hint } = envelopeLayout(screen);
            // The hint is one line, 30px high.
            expect(hint + 30).toBeLessThanOrEqual(screen.height);
            expect(hint).toBeGreaterThanOrEqual(envelope.top + envelope.height);
        },
    );

    it.each([
        PHONE,
        { width: 320, height: 568 },
        { width: 360, height: 640 },
        { width: 820, height: 1180 },
        // Held sideways, narrower than a computer.
        { width: 568, height: 320 },
        { width: 667, height: 375 },
        { width: 740, height: 360 },
        { width: 844, height: 390 },
        COMPUTER,
    ])('keeps the seal off the title on $width x $height', (screen) => {
        const { seal, title } = envelopeLayout(screen);
        // Two names and the smaller "&" between them.
        const lines = title.size * TITLE_LINE * 2.7;
        expect(seal.top + seal.size / 2).toBeLessThanOrEqual(title.top - lines / 2);
    });

    it('fills a tablet held upright', () => {
        expect(envelopeLayout({ width: 820, height: 1180 }).wide).toBe(false);
    });

    it.each([PHONE, COMPUTER, { width: 320, height: 568 }, { width: 844, height: 390 }])(
        'keeps the card inside the envelope on $width x $height',
        (screen) => {
            const { card, envelope } = envelopeLayout(screen);
            const shown = (screen.height - card.cut.top - card.cut.bottom) * card.scale;
            expect((screen.width - card.cut.left - card.cut.right) * card.scale).toBeLessThanOrEqual(envelope.width);
            expect(card.rest - shown / 2).toBeGreaterThanOrEqual(envelope.top);
            expect(card.cut.left).toBeGreaterThanOrEqual(0);
        },
    );
});

type Rect = { left: number; top: number; right: number; bottom: number };

const numbers = (text: unknown) => (String(text).match(/-?\d+(\.\d+)?(e-?\d+)?/g) ?? []).map(Number);

// Where a box of the screen is drawn under "translateY(…px) scale(x[, y])" about the middle of the screen's width and `origin`.
function drawn(box: Rect, transform: unknown, screenWidth: number, origin: number): Rect {
    const [shift, x, y = x] = numbers(transform);
    const across = (at: number) => screenWidth / 2 + (at - screenWidth / 2) * x;
    const down = (at: number) => origin + (at - origin) * y + shift;
    return { left: across(box.left), top: down(box.top), right: across(box.right), bottom: down(box.bottom) };
}

const lerp = (from: number, to: number, p: number) => from + (to - from) * p;

describe('envelopeTimeline', () => {
    it.each([
        { width: 390, height: 844 },
        { width: 1440, height: 900 },
    ])("keeps the card's shadow round the card while it grows, on $width x $height", (screen) => {
        const { card } = envelopeLayout(screen);
        const { moves } = envelopeTimeline(envelopeLayout(screen));
        const move = (name: string) => moves.find(({ part }) => part === name)!;
        const [grows, shadow, slides] = [move('card'), move('shadow'), move('slides')];
        const { width, height } = screen;
        // The shadow's own box, as EnvelopeOpening places it.
        const box = { left: card.cut.left, top: card.cut.top, right: width - card.cut.right, bottom: height - card.cut.bottom };
        const [start, end] = grows.frames.map(({ transform, clipPath }) => ({ transform: numbers(transform), inset: numbers(clipPath).slice(0, 4) }));

        expect(shadow).toMatchObject({ duration: grows.duration, delay: grows.delay, easing: grows.easing });
        expect(shadow.frames).toHaveLength(9);
        expect(shadow.frames[0].transform).toBe(slides.frames[1].transform);
        expect(shadow.frames.map(({ opacity }) => opacity)).toEqual([1, 0.875, 0.75, 0.625, 0.5, 0.375, 0.25, 0.125, 0]);

        for (const p of [0, 0.5, 1]) {
            const [top, right, bottom, left] = start.inset.map((value, index) => lerp(value, end.inset[index], p));
            const [shift, scale] = start.transform.map((value, index) => lerp(value, end.transform[index], p));
            const expected = drawn(
                { left, top, right: width - right, bottom: height - bottom },
                `translateY(${shift}px) scale(${scale})`,
                width,
                card.origin,
            );
            const actual = drawn(box, shadow.frames[p * 8].transform, width, card.origin);
            for (const side of ['left', 'top', 'right', 'bottom'] as const) expect(Math.abs(actual[side] - expected[side])).toBeLessThan(0.5);
        }

        const last = drawn(box, shadow.frames[8].transform, width, card.origin);
        expect(last.left).toBeCloseTo(0);
        expect(last.top).toBeCloseTo(0);
        expect(last.right).toBeCloseTo(width);
        expect(last.bottom).toBeCloseTo(height);
    });

    it.each([PHONE, COMPUTER])('ends with the card on the whole screen, then fades, on $width x $height', (screen) => {
        const layout = envelopeLayout(screen);
        const { moves, fade } = envelopeTimeline(layout);
        const grows = moves.find(({ part }) => part === 'card')!;
        expect(grows.frames).toEqual([
            { transform: cardAt(layout.card, layout.card.out), clipPath: cardCut(layout.card) },
            { transform: 'translateY(0px) scale(1)', clipPath: 'inset(0px 0px 0px 0px round 0px)' },
        ]);
        expect(fade.delay).toBeGreaterThanOrEqual(Math.max(...moves.map(({ delay, duration }) => delay + duration)));
        // About 3 seconds in all.
        expect(fade.delay + fade.duration).toBeLessThan(3100);
    });
});
