import { lightTone } from '@/lib/contrast';
import { WALL_THEME_ID } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import { DEFAULT_SECONDARY } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

// How far the post cards' tone is mixed toward white from the page colour (spec option P1).
export const FEED_CARD_LIGHTEN = 0.6;

// What a Save my date theme draws behind the whole feed page: its colour, never a picture (KAN-327), and the light
// tone the post cards sit on.
export type FeedPageBackdrop = {
    color: string;
    cardColor: string;
};

// null on the wall theme, and when the host picked the feed's own background colour (that colour wins).
export function feedPageBackdrop(document: InvitationDocument, theme: ThemeDesign): FeedPageBackdrop | null {
    if (document.themeId === WALL_THEME_ID || document.overrides.backgroundColor) return null;
    const color = theme.colors.secondary || DEFAULT_SECONDARY;
    return { color, cardColor: lightTone(color, FEED_CARD_LIGHTEN) };
}

// The page's class for a backdrop (components/event/feedBackdrop.css); none without one.
export function feedBackdropClassName(backdrop: FeedPageBackdrop | null): string | undefined {
    return backdrop ? 'feed-backdrop' : undefined;
}
