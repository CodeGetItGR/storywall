import type { MediaResolver } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

import { STORY_THEME } from './invitation';

// Page backgrounds from the wedding themes on staging (copied 2026-12-01), and 001's place pictures (2026-12-17). Stories use these for a themed page,
// never a photo: themes only have painted backgrounds, and a photo behind the page is confusing.
// 001: light cream florals. 002: pale lavender. 005: dark olive leaves.
const THEMES = '/storybook-assets/themes';

export type StagingBackground = 'wedding-001-top' | 'wedding-001-content' | 'wedding-002-content' | 'wedding-005-top' | 'wedding-005-content';
type ThemeSlot = ThemeDesign['backgrounds']['content'];

// The phone and desktop pictures of one background, for stories that build the backdrop by hand.
export function stagingBackground(name: StagingBackground) {
    return { mobile: `${THEMES}/${name}-mobile.webp`, desktop: `${THEMES}/${name}-desktop.webp` };
}

// A theme slot that names one of the backgrounds above, for stories that build a ThemeDesign.
export function stagingSlot(name: StagingBackground, mode: ThemeSlot['mode'] = 'cover'): ThemeSlot {
    return { mode, mobile: { mediaId: `${name}-mobile` }, desktop: { mediaId: `${name}-desktop` }, stableRepeat: false };
}

// Resolves the media ids stagingSlot uses.
export const stagingThemeMedia: MediaResolver = (mediaId) => (mediaId.startsWith('wedding-') ? `${THEMES}/${mediaId}.webp` : undefined);

// Γάμος 001 as staging has it: its colours, its painted top and page backgrounds, and its church and reception
// pictures (it has no welcome one).
export const WEDDING_001_THEME: ThemeDesign = {
    ...STORY_THEME,
    colors: { text: '#92763a', primary: '#b89c75', buttonBg: '#93794d', secondary: '#efe7ec', buttonText: '#ffffff' },
    backgrounds: {
        ...STORY_THEME.backgrounds,
        top: stagingSlot('wedding-001-top'),
        content: stagingSlot('wedding-001-content'),
    },
    art: {
        ...STORY_THEME.art,
        ceremonyIcon: { image: { mediaId: 'wedding-001-ceremony-icon' }, scale: 1.26, animation: 'zoom' },
        receptionIcon: { image: { mediaId: 'wedding-001-reception-icon' }, scale: 1.48, animation: 'zoom' },
    },
};
