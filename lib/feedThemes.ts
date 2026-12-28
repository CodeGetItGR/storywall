import type { CSSProperties } from 'react';

import type { EventThemeFontDto } from '@/lib/api/types';
import { eventThemeStyle, isHexColor, themeFontScopeProps } from '@/lib/eventTheme';
import { FEED_SECTION_COLORS } from '@/lib/feedColorControls';
import { defaultFeedLayout, PLAIN_FEED_STYLE, WALL_THEME_ID } from '@/lib/feedLayout';
import { ownSectionBackground } from '@/lib/feedSectionBackground';
import { themeFrameTemplate, withCoverFrame } from '@/lib/feedThemeFrame';
import { hasCouple, themeBackgrounds, withThemeBackground, withThemeDesign } from '@/lib/feedThemeLookPlan';
import { FEED_BLOCK_FALLBACK_STYLE, PAGE_BACKGROUND } from '@/lib/feedThemeStyles';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationElement } from '@/lib/invitation/elements';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { KEEPS_SAVED_HEIGHT } from '@/lib/invitation/render';
import {
    type FeedSectionType,
    type InvitationSection,
    isFeedModeSectionType,
    isSaveMyDateSectionType,
    type SectionType,
} from '@/lib/invitation/sections';
import type { SectionStyle } from '@/lib/invitation/sectionStyle';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { planThemeSwitch, type ThemeSwitchTarget } from '@/lib/invitation/themeSwitch';

// The Theme page lists wall presets and Save my date themes in one radio group (KAN-244). A Save my
// date card's value carries its slug behind this mark; presets keep their ids, "No theme" is null.
const INVITATION_CHOICE = 'invitation:';

export function invitationThemeChoice(slug: string): string {
    return `${INVITATION_CHOICE}${slug}`;
}

// The Save my date theme a card names, or null for a wall preset or "No theme".
export function readThemeChoice(choice: string | null): string | null {
    return choice?.startsWith(INVITATION_CHOICE) ? choice.slice(INVITATION_CHOICE.length) : null;
}

// On a Save my date theme each feed block borrows the look of the theme's section of the first of
// these kinds it has.
export const FEED_BLOCK_LOOKS: Record<FeedSectionType, readonly SectionType[]> = {
    feedCover: ['top'],
    feedDetails: ['date', 'countdown'],
    feedRsvp: ['rsvp'],
};

function borrowedStyle(type: FeedSectionType, themeDocument: InvitationDocument): SectionStyle {
    for (const kind of FEED_BLOCK_LOOKS[type]) {
        const match = themeDocument.sections.find((section) => section.type === kind);
        if (match) return match.style;
    }
    return FEED_BLOCK_FALLBACK_STYLE;
}

function withStyle(section: InvitationSection, style: SectionStyle): InvitationSection {
    return { ...section, style } as InvitationSection;
}

// A theme change gives every section the theme's background, except where the host gave it a colour or photo of its own.
// Without the sheet's colour controls (lib/feedColorControls.ts) there is none: a stored colour is the last theme's.
function keepOwnBackgrounds(current: InvitationDocument, themeImageIds: ReadonlySet<string>) {
    const own = new Map(FEED_SECTION_COLORS ? current.sections.map((section) => [section.id, ownSectionBackground(section, themeImageIds)]) : []);
    return (section: InvitationSection, background: SectionStyle['background']) =>
        withStyle(section, { ...section.style, background: own.get(section.id) ?? background });
}

// Feed mode's sections and the module blocks: the app's own look, whatever the theme.
function takesNoTheme(section: InvitationSection): boolean {
    return isFeedModeSectionType(section.type) || section.type === 'feedModule';
}

// The layout on a Save my date theme. The theme's own invitation has no feed blocks, so they are
// added to it with their borrowed looks; then the editor's switch restyles every block the host has.
// A block the theme has no kind for stays shown, in the plain look on the page (KAN-334).
// Each block keeps the background the theme was designed with (lib/feedThemeLookPlan.ts), which the invitation draws. A
// colour or photo the host gave a section of their own stays with it.
// Feed mode's sections and the module blocks take no other look: they stay shown, in the plain feed style.
// The theme's main frame goes on the cover (KAN-329); a theme without frames has none.
// A theme with a feed version (KAN-280) is restyled from that instead: see planFeedVersionSwitch.
export function planFeedThemeSwitch(
    current: InvitationDocument,
    picked: FeedThemeSwitchTarget,
    oldThemeImageIds: ReadonlySet<string>,
): InvitationDocument {
    const target = withoutDesignerHeights(picked);
    if (target.feedDocument) return planFeedVersionSwitch(current, target, target.feedDocument, oldThemeImageIds);
    const plain = current.sections.filter(takesNoTheme).map((section) => withStyle(section, PLAIN_FEED_STYLE));
    const template = [...themeTemplate(target), ...plain];
    const document = { ...target.document, sections: [...template, ...standIns(current, template)] };
    const switched = planThemeSwitch(current, { ...target, document }, oldThemeImageIds).document;
    const keepOwn = keepOwnBackgrounds(current, oldThemeImageIds);
    const backgroundOf = themeBackgrounds(target.document, hasCouple(current));
    const onTheme = (section: InvitationSection) =>
        takesNoTheme(section) ? withThemeBackground(section, backgroundOf) : keepOwn(section, backgroundOf(section) ?? PAGE_BACKGROUND);
    const framed = withCoverFrame({ ...switched, sections: switched.sections.map(onTheme) }, target);
    return withThemeDesign(framed, { sections: target.document.sections, theme: target.theme });
}

// The theme's own sections, plus the feed blocks with their borrowed looks: the looks the switch restyles after.
function themeTemplate(target: ThemeSwitchTarget): InvitationSection[] {
    const feedBlocks = defaultFeedLayout().sections.map((section) =>
        withStyle(section, borrowedStyle(section.type as FeedSectionType, target.document)),
    );
    return [...themeFrameTemplate(target), ...feedBlocks];
}

// A look for each of the host's blocks whose kind the theme has nowhere: their own content in the plain look on the
// page, with no theme pictures, text colour or font, so the switch keeps them shown (KAN-334). One per block, so blocks
// of a kind that may appear more than once each pair with their own. The game has none: only a design made of files
// draws it, so it is hidden until the next one that does (KAN-363).
function standIns(current: InvitationDocument, template: readonly InvitationSection[]): InvitationSection[] {
    const kinds = new Set(template.map((section) => section.type));
    return current.sections.filter((section) => !takesNoTheme(section) && section.type !== 'game' && !kinds.has(section.type)).map(plainStandIn);
}

function plainStandIn(section: InvitationSection): InvitationSection {
    const data = { ...(section.data as Record<string, unknown>) };
    delete data.textColor;
    delete data.font;
    const elements = section.elements.flatMap((element): InvitationElement[] => {
        if (element.kind === 'image' && element.image.source === 'theme') return [];
        return element.kind === 'text' ? [{ ...element, style: {} }] : [element];
    });
    return { ...section, locked: false, data, textStyles: {}, elements, style: FEED_BLOCK_FALLBACK_STYLE } as InvitationSection;
}

// The theme's feed version (KAN-280), when an admin saved one: the layout built on the feed with the hosts' tools.
export type FeedThemeSwitchTarget = ThemeSwitchTarget & { feedDocument?: InvitationDocument | null };

// The theme without the section heights its designer worked with: the original designs never show them to guests. A feed
// version keeps its own, which are meant.
function withoutDesignerHeights<T extends ThemeSwitchTarget>(target: T): T {
    const sections = target.document.sections.map((section) => {
        if (KEEPS_SAVED_HEIGHT.has(section.type)) return section;
        const style = { ...section.style };
        delete style.minHeight;
        delete style.paddingY;
        return withStyle(section, style);
    });
    return { ...target, document: { ...target.document, sections } };
}

// The layout on a theme with a feed version. Every block the host has takes the look of its counterpart there,
// background included, except a picture (KAN-327): then, and where it has none, the theme's own; a colour or photo the host gave a section of their own stays with it. Nothing is added: the admin's other blocks only give the look of one the host adds later.
// A block of a kind the feed version lacks stays shown, in the theme's own look for its kind, as on a theme without a feed version; one of a kind the theme has nowhere stays shown in the plain look (KAN-334).
// The feed version's background colour comes along. Feed mode's sections and the module blocks take no theme.
function planFeedVersionSwitch(
    current: InvitationDocument,
    target: ThemeSwitchTarget,
    feedDocument: InvitationDocument,
    oldThemeImageIds: ReadonlySet<string>,
): InvitationDocument {
    const source = { ...target, document: { ...feedDocument, sections: feedDocument.sections.map(withoutPicture) } };
    const versionKinds = new Set(feedDocument.sections.map((section) => section.type));
    const fallbacks = themeTemplate(target)
        .filter((section) => !versionKinds.has(section.type))
        .map((section) => withStyle(section, { ...section.style, background: PAGE_BACKGROUND }));
    const plain = current.sections.filter(takesNoTheme).map((section) => withStyle(section, PLAIN_FEED_STYLE));
    // The feed version's blocks first, so a kind it has always takes its look.
    const template = [...themeFrameTemplate(source), ...fallbacks, ...plain];
    const document = { ...target.document, sections: [...template, ...standIns(current, template)] };
    const switched = planThemeSwitch(current, { ...target, document }, oldThemeImageIds).document;
    const keepOwn = keepOwnBackgrounds(current, oldThemeImageIds);
    const backgroundOf = themeBackgrounds(target.document, hasCouple(current));
    const sections = switched.sections.map((section) =>
        withThemeBackground(takesNoTheme(section) ? section : keepOwn(section, section.style.background), backgroundOf),
    );
    const { backgroundColor } = feedDocument.overrides;
    const overrides = backgroundColor === undefined ? switched.overrides : { ...switched.overrides, backgroundColor };
    const framed = withCoverFrame({ ...switched, overrides, sections }, source);
    return withThemeDesign(framed, { sections: [...feedDocument.sections, ...target.document.sections], theme: target.theme });
}

// The feed draws colours only (KAN-327): a feed version's block on a picture gives the host the page's colour instead.
function withoutPicture(section: InvitationSection): InvitationSection {
    return section.style.background.kind === 'image' ? withStyle(section, { ...section.style, background: PAGE_BACKGROUND }) : section;
}

// The layout back on the event's wall theme.
export function planFeedWallSwitch(
    current: InvitationDocument,
    wall: ThemeDesign,
    eventType: string,
    oldThemeImageIds: ReadonlySet<string>,
): InvitationDocument {
    return planPlainSwitch(current, { themeId: WALL_THEME_ID, theme: wall, eventType, hasGame: false }, oldThemeImageIds);
}

// hasGame: the theme draws the game section (KAN-363). Without it that one is hidden, like any the theme has no kind for.
type PlainTheme = { themeId: string; theme: ThemeDesign; eventType: string; hasGame: boolean };

// The layout on a theme with no look of its own for any section: feed blocks in the plain style, Save my date blocks in a
// new block's look, without the old theme's images, frames and transitions.
export function planPlainSwitch(
    current: InvitationDocument,
    { themeId, theme, eventType, hasGame }: PlainTheme,
    oldThemeImageIds: ReadonlySet<string>,
): InvitationDocument {
    const sections = current.sections.flatMap((section) => {
        if (!isSaveMyDateSectionType(section.type)) return [withStyle(section, PLAIN_FEED_STYLE)];
        if (section.type === 'footer' || section.type === 'photoFrame' || (section.type === 'game' && !hasGame)) return [];
        return [createSection(section.type as NewSectionType, eventType)];
    });
    const template: InvitationDocument = { ...current, themeId, overrides: {}, sections };
    const switched = planThemeSwitch(current, { document: template, theme, imageIds: new Set() }, oldThemeImageIds).document;
    const keepOwn = keepOwnBackgrounds(current, oldThemeImageIds);
    // No frames or title of its own: the last theme's go.
    return withThemeDesign(
        withCoverFrame({ ...switched, sections: switched.sections.map((section) => keepOwn(section, section.style.background)) }, null),
        null,
    );
}

type ThemeCardTitle = {
    backgroundColor: string | null;
    titleColor: string | null;
    headingFont: EventThemeFontDto | null;
    // A Save my date theme's title font, as its design names it.
    titleFontFamily: string | null;
};

// How a theme card draws its title. A wall card: the preset's look, only on a usable background (no
// theme at all otherwise, EventThemeScope's rule). A Save my date card: its theme's title font and colour.
export function themeCardTitleLook({ backgroundColor, titleColor, headingFont, titleFontFamily }: ThemeCardTitle) {
    const themeStyle = eventThemeStyle(backgroundColor, { titleColor, headingFont });
    const colour = titleColor !== null && isHexColor(titleColor) ? titleColor : null;
    if (!titleFontFamily) {
        return {
            scopeProps: themeFontScopeProps(themeStyle ? headingFont : null),
            style: themeStyle,
            hasTitleColor: themeStyle !== undefined && colour !== null,
        };
    }
    const style = { ...themeStyle, '--event-heading-font': titleFontFamily, ...(colour ? { '--event-title': colour } : {}) } as CSSProperties;
    return { scopeProps: { 'data-theme-font': '' as const }, style, hasTitleColor: colour !== null };
}
