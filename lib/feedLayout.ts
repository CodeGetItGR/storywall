import type { EventThemeDto, FeedLayoutDto } from '@/lib/api/types';
import { themeFontFamily } from '@/lib/eventTheme';
import { moveSectionGraduatesToCover } from '@/lib/feedGraduates';
import type { FeedPageMode } from '@/lib/feedMode';
import { isFeedTypeOn } from '@/lib/feedPinned';
import { withMissingCoverFrame } from '@/lib/feedThemeFrame';
import { INVITATION_SCHEMA_VERSION, type InvitationDocument, upgradeInvitationDocument } from '@/lib/invitation/document';
import type { PhotoTone } from '@/lib/invitation/photoContrast';
import type { MediaResolver, SlotTones } from '@/lib/invitation/render';
import {
    FEED_PROMPT_MAX_LENGTH,
    FEED_SECTION_TYPES,
    type FeedSectionType,
    type InvitationSection,
    isFeedModeSectionType,
    isFeedSectionType,
    isSaveMyDateSectionType,
    type SectionType,
} from '@/lib/invitation/sections';
import type { SectionStyle } from '@/lib/invitation/sectionStyle';
import { type ThemeDesign, themeDesignSchema } from '@/lib/invitation/theme';

// The customizable feed (KAN-242). The top of the feed is an invitation document: the feed's own
// blocks (cover, details, RSVP) and Save my date blocks, each with its style. Cover and details keep
// fixed places, and RSVP too without Save my date; the host's order places the rest.

// document.themeId for a layout on the event's own wall theme.
export const WALL_THEME_ID = 'wall';

// The Save my date blocks a feed may hold. They need the save_my_date module. The list's types (lib/feedAddList)
// and the older ones a saved layout may still hold (parents, program), and the theme's framed photo (lib/feedThemeFrame).
export const PAID_FEED_SECTION_TYPES = [
    'coupleNames',
    'coupleProfilesSimple',
    'coupleContact',
    'date',
    'countdown',
    'locations',
    'photo',
    'blank',
    'parents',
    'parentsSimple',
    'godparents',
    'weddingSponsors',
    'weddingSponsorsSimple',
    'dressCode',
    'faq',
    'gallery',
    'invitation',
    'coupleProfiles',
    'ourStoryProposal',
    'program',
    'accommodation',
    'gift',
    'contact',
    'baby',
    'parentsPhoto',
    'graduates',
    'photoFrame',
] as const satisfies readonly SectionType[];

// Shared with the server prefetch, so it lives here rather than in the 'use client' hook.
export const feedLayoutKeys = {
    detail: (eventId: string) => ['events', eventId, 'feed-layout'] as const,
};

// A feed block before the host styles it: no background, no effect, today's look.
export const PLAIN_FEED_STYLE: SectionStyle = {
    background: { kind: 'color', color: 'transparent' },
    hostBackgrounds: { enabled: true, allowed: ['top', 'content', 'extra'] },
    textContrast: 'auto',
};

export function isPlainFeedStyle(style: SectionStyle): boolean {
    return (
        style.background.kind === 'color' &&
        style.background.color === 'transparent' &&
        !style.effect &&
        !style.transition &&
        style.textContrast === 'auto'
    );
}

export function newFeedBlock(type: FeedSectionType): InvitationSection {
    return {
        id: `feed-${type}`,
        type,
        name: type,
        visible: true,
        locked: false,
        data: {},
        textStyles: {},
        elements: [],
        style: PLAIN_FEED_STYLE,
    } as InvitationSection;
}

// What a new feed starts with besides the feed's own blocks. promptText: the photo prompt a new event of some types
// starts with (hooks/useFeedStarterPrompt), shown in Feed mode until the host changes it. sections: the hidden Save my
// date sections a new event of its type starts with (lib/feedStarterSections).
export type FeedStart = { promptText?: string; sections?: readonly InvitationSection[] };

// What an event with no saved layout draws: today's feed. Each block draws only when it has
// something to show (an RSVP to ask for). The start's sections go in order before RSVP, which stays last unless the start
// has it among them (a new event's order).
export function defaultFeedLayout(start: FeedStart = {}): InvitationDocument {
    const blocks = FEED_SECTION_TYPES.map(newFeedBlock);
    const rsvp = blocks.findIndex((section) => section.type === 'feedRsvp');
    const added = start.sections ?? [];
    const last = added.some((section) => section.type === 'feedRsvp') ? [] : blocks.slice(rsvp);
    const sections = [...blocks.slice(0, rsvp), ...added, ...last];
    if (start.promptText) sections.push(starterPrompt(start.promptText));
    return { schemaVersion: INVITATION_SCHEMA_VERSION, themeId: WALL_THEME_ID, overrides: {}, sections };
}

// Built here rather than with lib/feedSections' createFeedModeSection, which imports this file.
function starterPrompt(text: string): InvitationSection {
    return {
        id: 'feed-feedPrompt',
        type: 'feedPrompt',
        name: 'feedPrompt',
        visible: true,
        locked: false,
        data: { text: text.slice(0, FEED_PROMPT_MAX_LENGTH) },
        textStyles: {},
        elements: [],
        style: PLAIN_FEED_STYLE,
    } as InvitationSection;
}

export type FeedFrame = {
    // Always drawn: the cover can't be hidden.
    cover: InvitationSection;
    // The host-ordered blocks between stories and the end: the Save my date blocks, and RSVP on an event with Save
    // my date.
    middle: InvitationSection[];
    // RSVP's fixed place, last; null when it is one of the middle blocks.
    rsvp: InvitationSection | null;
    // Feed mode's sections, in the host's order: under the stories in Feed mode, above the posts on the one page.
    feed: InvitationSection[];
};

// rsvpMoves: the event has Save my date, so RSVP is one of the host's blocks (spec item 17).
export type FeedFrameOptions = { ended: boolean; rsvpMoves?: boolean };

// The layout split into the page's fixed places. After the event the page stays the same but for RSVP, which
// leaves it, wherever it sits (KAN-323).
// The details block isn't drawn: the date and place live in the header and the schedule. It stays in the
// layout, shown, because the public view shares the event's date, sessions and place while it is.
export function feedFrame(layout: InvitationDocument, { ended, rsvpMoves = false }: FeedFrameOptions): FeedFrame {
    const shown = (type: FeedSectionType) => layout.sections.find((section) => section.type === type && section.visible) ?? null;
    const isMiddle = (section: InvitationSection) =>
        (!isFeedSectionType(section.type) && !isFeedModeSectionType(section.type)) || (rsvpMoves && !ended && section.type === 'feedRsvp');
    return {
        cover: layout.sections.find((section) => section.type === 'feedCover') ?? newFeedBlock('feedCover'),
        middle: layout.sections.filter((section) => section.visible && isMiddle(section)),
        rsvp: ended || rsvpMoves ? null : shown('feedRsvp'),
        feed: layout.sections.filter((section) => section.visible && isFeedModeSectionType(section.type) && isFeedTypeOn(section.type)),
    };
}

// The section the invitation ends with: the last one guests get, as edit mode's frame holds the hidden ones too. draws:
// whether a section has anything to draw. Null when only the cover shows.
export function lastDrawnSection({ middle, rsvp }: FeedFrame, draws: (section: InvitationSection) => boolean): InvitationSection | null {
    const sections = rsvp ? [...middle, rsvp] : middle;
    return sections.findLast((section) => section.visible && draws(section)) ?? null;
}

// What an event without Save my date shows of its layout: its Save my date sections, module blocks among them, stay
// saved but don't draw.
export function withoutSaveMyDateSections(layout: InvitationDocument): InvitationDocument {
    return { ...layout, sections: layout.sections.filter((section) => !isSaveMyDateSectionType(section.type) && section.type !== 'feedModule') };
}

// A feed block draws inside the invitation section shell (background, effect, transition) on a
// Save my date theme, or once the host styled it.
export function shellsFeedBlock(themeId: string, section: InvitationSection): boolean {
    return themeId !== WALL_THEME_ID || !isPlainFeedStyle(section.style);
}

// Whether the top of the feed needs the invitation root (theme fonts, colours, effects). The plain
// default layout doesn't, so it draws exactly today's markup.
export function usesInvitationLook(layout: InvitationDocument): boolean {
    return layout.sections.some(
        (section) => (!isFeedSectionType(section.type) && !isFeedModeSectionType(section.type)) || shellsFeedBlock(layout.themeId, section),
    );
}

// Whether this mode draws the invitation root: the layout needs it, or the Invitation has the default look (KAN-346).
export function drawsLook({ look, defaultLook }: { look: boolean; defaultLook: unknown }, mode: FeedPageMode): boolean {
    return look || (mode === 'invitation' && Boolean(defaultLook));
}

const WALL_TEXT = '#2f2b2d';
const PLAIN_BACKGROUND = { mode: 'cover', stableRepeat: false } as const;

// The design Save my date blocks and styled feed blocks draw with on the wall theme: the event's
// colours and heading font, no artwork.
export function wallThemeDesign(theme: EventThemeDto | null): ThemeDesign {
    const titleFont = theme?.headingFont ? themeFontFamily(theme.headingFont) : 'var(--font-sans)';
    return {
        backgrounds: { top: PLAIN_BACKGROUND, content: PLAIN_BACKGROUND, extra: PLAIN_BACKGROUND },
        art: {},
        colors: { primary: theme?.titleColor ?? WALL_TEXT, secondary: theme?.backgroundColor ?? '#FFFFFF', text: WALL_TEXT },
        fonts: { title: titleFont, body: 'var(--font-sans)' },
        autoTextContrast: true,
        photoShape: 'rounded',
        textAnimation: 'none',
        elements: [],
        frames: [],
        transitions: [],
    };
}

export type FeedLayoutView = {
    document: InvitationDocument;
    theme: ThemeDesign;
    media: MediaResolver;
    // How light the theme's page picture is; null on the wall theme, without a picture, or until measured.
    pageTone: PhotoTone | null;
    // How light each of the theme's backgrounds is, for text on them; null when the server hasn't said.
    slotTones: SlotTones | null;
    // The revision the next save names: 0 before the first save.
    revision: number;
    // null on the wall theme.
    themeSlug: string | null;
    // Something is saved that this version of the app can't read (a newer one saved it): what is drawn only stands in for
    // it, under its revision, so saving it would replace the real one.
    unreadable?: true;
};

// Every save of a layout read here goes through this first. Throws on a stand-in for one that can't be read.
export function requireReadable<T extends Pick<FeedLayoutView, 'unreadable'>>(layout: T): T {
    if (layout.unreadable) throw new Error("The saved feed layout can't be read by this version");
    return layout;
}

// The API answer as the feed draws it. Nothing saved, or a document it can't read, draws the
// default layout; a theme design it can't read draws the wall look. Both of those are marked unreadable. Never throws.
// start: see defaultFeedLayout; it only shows while nothing is saved.
export function readFeedLayout(dto: FeedLayoutDto | null, wallTheme: EventThemeDto | null, start?: FeedStart): FeedLayoutView {
    const urls = dto?.imageUrls ?? {};
    const media: MediaResolver = (mediaId) => urls[mediaId];
    const wall = wallThemeDesign(wallTheme);
    const revision = dto?.revision ?? 0;
    if (!dto) return { document: defaultFeedLayout(start), theme: wall, media, pageTone: null, slotTones: null, revision, themeSlug: null };

    let document: InvitationDocument;
    try {
        document = moveSectionGraduatesToCover(upgradeInvitationDocument(dto.document));
    } catch {
        return { document: defaultFeedLayout(start), theme: wall, media, pageTone: null, slotTones: null, revision, themeSlug: null, unreadable: true };
    }
    if (document.themeId === WALL_THEME_ID) return { document, theme: wall, media, pageTone: null, slotTones: null, revision, themeSlug: null };

    const design = themeDesignSchema.safeParse(dto.design);
    if (!design.success) {
        const view = { document: { ...document, themeId: WALL_THEME_ID }, theme: wall, media, pageTone: null, slotTones: null, revision, themeSlug: null };
        // A deleted theme sends no slug: nothing is left to lose, and the host may pick another.
        return dto.themeSlug === null ? view : { ...view, unreadable: true };
    }
    return { document: withMissingCoverFrame(document, design.data), theme: design.data, media, pageTone: dto.pageTone ?? null, slotTones: dto.slotTones ?? null, revision, themeSlug: dto.themeSlug };
}
