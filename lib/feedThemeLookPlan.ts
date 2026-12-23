import { COVER_FRAME_SUFFIX } from '@/lib/feedThemeFrame';
import { slotTextColors } from '@/lib/feedThemeLook';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationElement } from '@/lib/invitation/elements';
import type { TextStyle } from '@/lib/invitation/primitives';
import type { ThemeSlot } from '@/lib/invitation/render';
import type { FeedModuleKey, InvitationSection, PartnerFrame, SectionType } from '@/lib/invitation/sections';
import type { SectionStyle } from '@/lib/invitation/sectionStyle';
import type { ThemeDesign } from '@/lib/invitation/theme';

// What a theme switch keeps of the theme's own design, for a new event's invitation to draw (lib/feedThemeLook.ts): each
// section's background, the title's style with the pictures around it, and the frames of the couple's photos. An older
// event stores them too and draws none of them.

type Background = SectionStyle['background'];

// The sections a theme may have in place of one, first match first: their background fits it.
const KIN: Partial<Record<SectionType, readonly SectionType[]>> = {
    feedCover: ['top'],
    feedDetails: ['date', 'countdown'],
    feedRsvp: ['rsvp'],
    coupleProfiles: ['coupleProfilesSimple'],
    weddingSponsors: ['weddingSponsorsSimple'],
    contact: ['coupleContact'],
    coupleContact: ['contact'],
};

// The sections a tool's block stands for.
const MODULE_KIN: Partial<Record<FeedModuleKey, readonly SectionType[]>> = {
    schedule: ['programIcons', 'program'],
    wishlist: ['gift'],
    gallery: ['gallery'],
};

function hasBackground({ kind, ...background }: Background): boolean {
    if (kind === 'theme') return (background as { slot?: string }).slot !== 'auto';
    return !(kind === 'color' && (background as { color?: string }).color === 'transparent');
}

// Themes from before the couple's section build it by hand: two framed photos with their names.
function isFramedCouple(section: InvitationSection): boolean {
    return section.type === 'blank' && section.elements.filter((element) => element.kind === 'photoFrame').length > 1;
}

type SlotColors = ReturnType<typeof slotTextColors>;

// The original always opens on its top background, whatever its data says, so a stored slot can be wrong: it is when the
// title is in the colour the theme writes on its top background and not in the one it writes on that slot.
function topSlot(top: InvitationSection, stored: ThemeSlot | 'auto', written: SlotColors): ThemeSlot {
    if (stored === 'auto') return 'top';
    const color = titleStyleOf(top)?.color;
    return color && written.top === color && written[stored] !== color ? 'top' : stored;
}

function titleStyleOf(top: InvitationSection): TextStyle | undefined {
    const title = top.elements.find((element) => element.kind === 'text' && element.role === 'title');
    return title?.kind === 'text' ? title.style : top.textStyles.title;
}

// An "auto" background is the slot its place in the theme gives it, as the original invitation alternates them.
function placedBackground(section: InvitationSection, index: number, written: SlotColors): Background {
    const { background } = section.style;
    if (background.kind !== 'theme') return background;
    if (section.type === 'top') return { kind: 'theme', slot: topSlot(section, background.slot, written) };
    if (background.slot !== 'auto') return background;
    return { kind: 'theme', slot: index % 2 === 0 ? 'top' : 'content' };
}

// The background the theme was designed with for one of the host's sections; undefined when it has nothing alike.
export function themeBackgrounds(theme: Pick<InvitationDocument, 'sections'>): (section: InvitationSection) => Background | undefined {
    const written = slotTextColors({ sections: theme.sections.filter((section) => section.type !== 'top') });
    const placed = theme.sections.map((section, index) => ({ section, background: placedBackground(section, index, written) }));
    const ofType = (type: SectionType) => placed.find(({ section }) => section.type === type)?.background;
    return (section) => {
        const kin = section.type === 'feedModule' ? (MODULE_KIN[section.data.module] ?? []) : [section.type, ...(KIN[section.type] ?? [])];
        for (const type of kin) {
            const background = ofType(type);
            if (background) return background;
        }
        return section.type === 'coupleProfiles' ? placed.find((item) => isFramedCouple(item.section))?.background : undefined;
    };
}

// The section on the theme's background, unless it already has one.
export function withThemeBackground(section: InvitationSection, backgroundOf: ReturnType<typeof themeBackgrounds>): InvitationSection {
    if (hasBackground(section.style.background)) return section;
    const background = backgroundOf(section);
    return background ? ({ ...section, style: { ...section.style, background } } as InvitationSection) : section;
}

type ThemeLookSource = { sections: readonly InvitationSection[]; theme: ThemeDesign };

const isThemePicture = (element: InvitationElement) => element.kind === 'image' && element.image.source === 'theme';

// The title's look, without the space the designer left around those very words.
function titleLook(style: TextStyle | undefined): TextStyle | undefined {
    if (!style) return undefined;
    const look = { ...style };
    delete look.align;
    delete look.marginTop;
    delete look.marginBottom;
    return Object.keys(look).length ? look : undefined;
}

function coverLook({ sections }: ThemeLookSource) {
    const version = sections.find((section) => section.type === 'feedCover' && section.data.titleStyle);
    const top = version ?? sections.find((section) => section.type === 'top');
    if (!top) return { before: [], after: [] };
    const style = top.type === 'feedCover' ? top.data.titleStyle : titleStyleOf(top);
    const frame = top.elements.findIndex((element) => element.kind === 'photoFrame');
    const pictures = top.elements.map((element, index) => ({ element, index })).filter(({ element }) => isThemePicture(element));
    return {
        titleStyle: titleLook(style),
        before: pictures.filter(({ index }) => index < frame).map(({ element }) => element),
        after: pictures.filter(({ index }) => index > frame).map(({ element }) => element),
    };
}

function withCoverLook(cover: Extract<InvitationSection, { type: 'feedCover' }>, source: ThemeLookSource | null): InvitationSection {
    const { titleStyle, before, after } = source ? coverLook(source) : { titleStyle: undefined, before: [], after: [] };
    const data = { ...cover.data, titleStyle };
    if (!titleStyle) delete data.titleStyle;
    const own = cover.elements.filter((element) => !isThemePicture(element));
    const named = (elements: InvitationElement[], side: string) =>
        elements.map((element, index) => ({ ...element, id: `${cover.id}-${side}-${index}` }) as InvitationElement);
    const frame = own.findIndex((element) => element.id === `${cover.id}${COVER_FRAME_SUFFIX}`);
    const at = frame === -1 ? 0 : frame;
    return { ...cover, data, elements: [...own.slice(0, at), ...named(before, 'above'), ...own.slice(at), ...named(after, 'below')] };
}

function coupleFrames({ sections, theme }: ThemeLookSource): readonly (PartnerFrame | undefined)[] {
    const known = new Set(theme.frames.map((frame) => frame.id));
    const version = sections.find((section) => section.type === 'coupleProfiles' && (section.data.partnerA.frame || section.data.partnerB.frame));
    if (version?.type === 'coupleProfiles') return [version.data.partnerA.frame, version.data.partnerB.frame];
    return (sections.find(isFramedCouple)?.elements ?? []).flatMap((element) => {
        if (element.kind !== 'photoFrame') return [];
        const { frameId, boxScale, animation } = element;
        return [known.has(frameId) ? { frameId, boxScale, animation } : undefined];
    });
}

function withPartnerFrames(couple: Extract<InvitationSection, { type: 'coupleProfiles' }>, source: ThemeLookSource | null): InvitationSection {
    const [first, second] = source ? coupleFrames(source) : [];
    const framed = <T extends { frame?: PartnerFrame }>(partner: T, frame: PartnerFrame | undefined): T => {
        const next = { ...partner, frame };
        if (!frame) delete next.frame;
        return next;
    };
    const { partnerA, partnerB } = couple.data;
    return { ...couple, data: { ...couple.data, partnerA: framed(partnerA, first), partnerB: framed(partnerB, second) } };
}

// The layout with the theme's title style and pictures on the cover and its frames on the couple's photos; source null
// (the wall): with none. Run it after the cover has its frame.
export function withThemeDesign(layout: InvitationDocument, source: ThemeLookSource | null): InvitationDocument {
    const sections = layout.sections.map((section) => {
        if (section.type === 'feedCover') return withCoverLook(section, source);
        return section.type === 'coupleProfiles' ? withPartnerFrames(section, source) : section;
    });
    return { ...layout, sections };
}
