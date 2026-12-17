import type { InvitationSection } from '@/lib/invitation/sections';

// A block's tools end 44 px down (FeedBlockTools). While editing, its content starts 28 px below them.
export const FEED_TOOLS_ROOM = 72;
// A section's own top padding and smallest height (invitation.css .section, .footer). A photo has no padding.
const SECTION_PAD = 56;
const SECTION_MIN_HEIGHT = 180;
const FOOTER_PAD = 10;
const FOOTER_MIN_HEIGHT = 44;

function guestBox(type: InvitationSection['type']): { top: number; minHeight: number | null } {
    if (type === 'photo') return { top: 0, minHeight: null };
    if (type === 'footer') return { top: FOOTER_PAD, minHeight: FOOTER_MIN_HEIGHT };
    return { top: SECTION_PAD, minHeight: SECTION_MIN_HEIGHT };
}

export type FeedToolsRoom = {
    // The section's top padding while editing.
    padding: number;
    // How much taller that makes it than guests see it.
    extra: number;
    // The section's smallest height while editing, so the block stays `extra` taller than guests see it. None for a photo,
    // whose own picture sets its height.
    minHeight?: number;
};

// A Save my date block's height bar in the feed editor (KAN-340): every one but the footer, as for hosts in the editor.
export function hasFeedHeightHandle({ type }: Pick<InvitationSection, 'type'>): boolean {
    return type !== 'footer';
}

// The room a Save my date section makes for its tools while editing (KAN-340): its own top padding grows to at least
// FEED_TOOLS_ROOM, and its smallest height grows by as much, so a saved height still reads as guests see it.
export function feedToolsRoom({ type, style }: Pick<InvitationSection, 'type' | 'style'>): FeedToolsRoom {
    const guest = guestBox(type);
    const guestTop = style.paddingY ?? guest.top;
    const padding = Math.max(FEED_TOOLS_ROOM, guestTop);
    const extra = padding - guestTop;
    if (guest.minHeight === null) return { padding, extra };
    return { padding, extra, minHeight: (style.minHeight || guest.minHeight) + extra };
}
