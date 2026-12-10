import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { lightTone } from '@/lib/contrast';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { FEED_CARD_LIGHTEN, feedBackdropClassName, feedPageBackdrop } from '@/lib/feedPageBackdrop';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import type { ThemeDesign } from '@/lib/invitation/theme';

const themed = { ...defaultFeedLayout(), themeId: 'olive' };

describe('feedPageBackdrop', () => {
    it("is the theme's colour alone, never its content picture (KAN-327)", () => {
        expect(SAMPLE_THEME.backgrounds.content.desktop).toBeDefined();
        expect(feedPageBackdrop(themed, SAMPLE_THEME)).toEqual({ color: '#efe7ec', cardColor: lightTone('#efe7ec', FEED_CARD_LIGHTEN) });
    });

    it('keeps a dark colour as it is', () => {
        const dark = { ...SAMPLE_THEME, colors: { ...SAMPLE_THEME.colors, secondary: '#2F2B2D' } } as ThemeDesign;
        expect(feedPageBackdrop(themed, dark)?.color).toBe('#2F2B2D');
    });

    it('is null on the wall theme, and when the host picked a background colour', () => {
        expect(feedPageBackdrop(defaultFeedLayout(), wallThemeDesign(null))).toBeNull();
        const coloured = produce(themed, (draft) => {
            draft.overrides.backgroundColor = '#F5E6D3';
        });
        expect(feedPageBackdrop(coloured, SAMPLE_THEME)).toBeNull();
    });
});

describe('feedBackdropClassName', () => {
    it('marks a page with a backdrop, and nothing without one', () => {
        expect(feedBackdropClassName(feedPageBackdrop(themed, SAMPLE_THEME))).toBe('feed-backdrop');
        expect(feedBackdropClassName(null)).toBeUndefined();
    });
});
