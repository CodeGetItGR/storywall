import { describe, expect, it } from 'vitest';

import { contrastRatio } from '@/lib/contrast';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import { onCard, stayVars } from '@/lib/invitation/sectionCss';
import { readableShade } from '@/lib/pageTone';

const plain = { ...buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, () => undefined), textColor: '#92763a' };
const themed: RenderContext = { ...plain, themeLook: { autoSlots: new Map(), slotText: {} } };
const textOn = (fillColor: string, ctx: RenderContext) =>
    (stayVars({ ...SAMPLE_SECTIONS.accommodation.data, cardStyle: { fillColor } }, ctx) as Record<string, string>)['--stay-fill-text'];

describe('text on a card', () => {
    it("is the theme's colour on a new event's invitation, where it reads", () => {
        expect(textOn('#ffffff', themed)).toBe(readableShade('#ffffff', '#92763a'));
        expect(textOn('#ffffff', plain)).not.toBe('#92763a');
    });

    it('is a shade of it where it does not', () => {
        for (const fill of ['#a08a55', '#f8f3e8', '#3b2f20']) expect(contrastRatio(fill, textOn(fill, themed))).toBeGreaterThanOrEqual(4.5);
    });

    it("keeps the card's own texts readable on the card, not on the section behind it", () => {
        const band = { ...themed, readable: () => '#ffffff' };
        expect(contrastRatio('#f8f3e8', onCard('#f8f3e8', band).readable!('#d6c36f'))).toBeGreaterThanOrEqual(4.5);
        expect(onCard(undefined, band)).toBe(band);
        expect(onCard('#f8f3e8', plain)).toBe(plain);
    });
});
