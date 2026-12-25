import { describe, expect, it } from 'vitest';

import { contrastRatio } from '@/lib/contrast';
import { DEFAULT_LOOKS } from '@/lib/defaultLook';
import { INVITATION_SCHEMA_VERSION } from '@/lib/invitation/document';
import { buildRenderContext, type MediaResolver } from '@/lib/invitation/render';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { liningOf, openingLook, type OpeningLookSource, openingPictures, pageStyle, topStyle } from '@/lib/openings/openingLook';

const slot = (name: string) => ({ mode: 'cover' as const, mobile: { mediaId: `${name}-m` }, desktop: { mediaId: `${name}-d` }, stableRepeat: false });
const media: MediaResolver = (id) => `/${id}.webp`;

function look(theme: Partial<ThemeDesign>, page: Partial<OpeningLookSource> = {}) {
    const design = { ...SAMPLE_THEME, ...theme };
    const ctx = buildRenderContext({ schemaVersion: INVITATION_SCHEMA_VERSION, themeId: 't', overrides: {}, sections: [] }, design, media);
    return openingLook({ ctx, backdrop: null, pageBackground: null, defaultLook: null, ...page });
}

const WEDDING = { primary: '#b89c75', secondary: '#efe7ec', text: '#92763a', buttonBg: '#93794d' };
const backdrop = (tiled: boolean) =>
    ({ color: '#FBF7F2', image: { mobile: '/content-m.webp', desktop: '/content-d.webp' }, tiled }) as OpeningLookSource['backdrop'];

describe('openingLook', () => {
    it("mixes the paper and the seal from the theme's colours", () => {
        const { paper, seal, line } = look({ colors: WEDDING });
        expect(line).toBe('#b89c75');
        expect(paper).toBe('#ECE4DA');
        expect(seal).toBe('#8B6C44');
    });

    it('takes the line colour for the seal without a button colour', () => {
        const { buttonBg: _none, ...colors } = WEDDING;
        expect(look({ colors }).seal).toBe('#AB8B67');
    });

    // Every look the app draws by itself, and three that start out hard to read.
    it.each([
        ...Object.values(DEFAULT_LOOKS).map(({ theme }) => theme.colors),
        WEDDING,
        { primary: '#f09d9d', secondary: '#ffffff', text: '#db667e' },
        { primary: '#fff', secondary: '#ffffff', text: '#ffffff' },
    ])('writes on the paper in a colour that reads: $text on $primary', (colors) => {
        const { ink, paper } = look({ colors });
        expect(contrastRatio(ink, paper)).toBeGreaterThanOrEqual(4.5);
    });

    it('draws on the page the invitation has', () => {
        expect(pageStyle(look({}), false)).toEqual({ background: '#FFFFFF' });
        expect(pageStyle(look({}, { pageBackground: '#112233' }), false)).toEqual({ background: '#112233' });
        expect(pageStyle(look({}, { defaultLook: DEFAULT_LOOKS.wedding }), false).background).toContain('linear-gradient');
        expect(pageStyle(look({}, { backdrop: backdrop(false) }), true)).toMatchObject({
            backgroundColor: '#FBF7F2',
            backgroundImage: 'url("/content-d.webp")',
            backgroundSize: 'cover',
        });
        expect(pageStyle(look({}, { backdrop: backdrop(true) }), false)).toMatchObject({ backgroundSize: '390px auto', backgroundRepeat: 'repeat' });
    });

    it("uses the theme's own pictures, and lists the ones to wait for", () => {
        const themed = look({ backgrounds: { ...SAMPLE_THEME.backgrounds, top: slot('top') } }, { backdrop: backdrop(false) });
        expect(topStyle(themed, false).backgroundImage).toBe('url("/top-m.webp")');
        expect(liningOf(themed, true)).toBe('/content-d.webp');
        expect(openingPictures(themed, false)).toEqual(['/content-m.webp', '/top-m.webp']);
        // A tile would be blown up in the lining.
        expect(liningOf(look({}, { backdrop: backdrop(true) }), true)).toBeNull();
    });
});
