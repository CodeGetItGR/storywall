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

describe('envelopeTimeline', () => {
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
