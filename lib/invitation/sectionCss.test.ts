import { describe, expect, it } from 'vitest';

import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import { stayVars } from '@/lib/invitation/sectionCss';

const plain = { ...buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, () => undefined), textColor: '#92763a' };
const themed: RenderContext = { ...plain, themeLook: { autoSlots: new Map(), slotText: {} } };
const textOn = (fillColor: string, ctx: RenderContext) =>
    (stayVars({ ...SAMPLE_SECTIONS.accommodation.data, cardStyle: { fillColor } }, ctx) as Record<string, string>)['--stay-fill-text'];

describe('text on a card', () => {
    it("is the theme's colour on a new event's invitation, where it reads", () => {
        expect(textOn('#ffffff', themed)).toBe('#92763a');
        expect(textOn('#ffffff', plain)).not.toBe('#92763a');
    });

    it('is ink or white where it does not', () => {
        expect(textOn('#a08a55', themed)).toBe(textOn('#a08a55', plain));
    });
});
