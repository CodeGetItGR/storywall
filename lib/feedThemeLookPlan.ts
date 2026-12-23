import { scheduleStyles } from '@/lib/feedScheduleLook';
import { COVER_FRAME_SUFFIX } from '@/lib/feedThemeFrame';
import { slotTextColors } from '@/lib/feedThemeLook';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationElement } from '@/lib/invitation/elements';
import type { TextStyle } from '@/lib/invitation/primitives';
import type { ThemeSlot } from '@/lib/invitation/render';
import type { FeedModuleKey, InvitationSection, PartnerFrame, SectionDecoration, SectionType } from '@/lib/invitation/sections';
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

// Themes from before the couple's section build it by hand: two framed photos with their names. A baptism's theme does the
// same for the parents.
function isFramedCouple(section: InvitationSection): boolean {
    return section.type === 'blank' && section.elements.filter((element) => element.kind === 'photoFrame').length > 1;
}

// A baptism's theme names the godparents by hand too, right after the parents.
function isHandmadeGodparents(sections: readonly InvitationSection[], index: number): boolean {
    const previous = sections[index - 1];
    return sections[index].type === 'blank' && Boolean(previous) && isFramedCouple(previous);
}

export function hasCouple({ sections }: Pick<InvitationDocument, 'sections'>): boolean {
    return sections.some((section) => section.type === 'coupleProfiles');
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

// The background the theme was designed with for one of the host's sections; undefined when it has nothing alike. couple:
// the host has the couple's section, so the theme's two framed photos are theirs and not the parents'.
export function themeBackgrounds(theme: Pick<InvitationDocument, 'sections'>, couple: boolean): (section: InvitationSection) => Background | undefined {
    const written = slotTextColors({ sections: theme.sections.filter((section) => section.type !== 'top') });
    const placed = theme.sections.map((section, index) => ({ section, background: placedBackground(section, index, written) }));
    const ofType = (type: SectionType) => placed.find(({ section }) => section.type === type)?.background;
    return (section) => {
        const kin = section.type === 'feedModule' ? (MODULE_KIN[section.data.module] ?? []) : [section.type, ...(KIN[section.type] ?? [])];
        for (const type of kin) {
            const background = ofType(type);
            if (background) return background;
        }
        if (section.type === (couple ? 'coupleProfiles' : 'parentsPhoto')) return placed.find((item) => isFramedCouple(item.section))?.background;
        if (couple || section.type !== 'godparents') return undefined;
        return placed.find((_, index) => isHandmadeGodparents(theme.sections, index))?.background;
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

// The space between two texts of the original, whose margins collapse as in any page.
function gapBetween(above: TextStyle, below: TextStyle): number {
    const bottom = above.marginBottom ?? 0;
    const top = below.marginTop ?? TEXT_GAP;
    return Math.max(bottom, top, 0) + Math.min(bottom, top, 0);
}

// The space above an added text that names none.
const TEXT_GAP = 18;

// The "&" between the theme's own two names: its look, and the space it leaves to each. It is in the body font unless the
// theme wrote it as a heading.
function joinerStyleOf(top: InvitationSection): TextStyle | undefined {
    const texts = top.elements.filter((element) => element.kind === 'text');
    const at = texts.findIndex(({ text }) => text.trim() === '&');
    const [first, joiner, second] = [texts[at - 1], texts[at], texts[at + 1]];
    if (at < 1 || !second) return undefined;
    const font = joiner.style.font ?? (joiner.role === 'paragraph' ? 'var(--body-font)' : 'var(--title-font)');
    return { ...titleLook(joiner.style), font, marginTop: gapBetween(first.style, joiner.style), marginBottom: gapBetween(joiner.style, second.style) };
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
        joinerStyle: top.type === 'feedCover' ? top.data.joinerStyle : joinerStyleOf(top),
        before: pictures.filter(({ index }) => index < frame).map(({ element }) => element),
        after: pictures.filter(({ index }) => index > frame).map(({ element }) => element),
    };
}

function withCoverLook(cover: Extract<InvitationSection, { type: 'feedCover' }>, source: ThemeLookSource | null): InvitationSection {
    const { titleStyle, joinerStyle, before, after } = source ? coverLook(source) : { titleStyle: undefined, joinerStyle: undefined, before: [], after: [] };
    const data = { ...cover.data, titleStyle, joinerStyle };
    if (!titleStyle) delete data.titleStyle;
    if (!joinerStyle) delete data.joinerStyle;
    const own = cover.elements.filter((element) => !isThemePicture(element));
    const named = (elements: InvitationElement[], side: string) =>
        elements.map((element, index) => ({ ...element, id: `${cover.id}-${side}-${index}` }) as InvitationElement);
    const frame = own.findIndex((element) => element.id === `${cover.id}${COVER_FRAME_SUFFIX}`);
    const at = frame === -1 ? 0 : frame;
    return { ...cover, data, elements: [...own.slice(0, at), ...named(before, 'above'), ...own.slice(at), ...named(after, 'below')] };
}

type Frames = readonly (PartnerFrame | undefined)[];

// The frames a feed version of the theme already gives the couple or the parents.
function versionFrames(section: InvitationSection): Frames {
    if (section.type === 'coupleProfiles') return [section.data.partnerA.frame, section.data.partnerB.frame];
    return section.type === 'parentsPhoto' ? [section.data.parentA.frame, section.data.parentB.frame] : [];
}

function photoFrames({ sections, theme }: ThemeLookSource, type: 'coupleProfiles' | 'parentsPhoto'): Frames {
    const known = new Set(theme.frames.map((frame) => frame.id));
    const version = sections.filter((section) => section.type === type).map(versionFrames).find((frames) => frames.some(Boolean));
    if (version) return version;
    return (sections.find(isFramedCouple)?.elements ?? []).flatMap((element) => {
        if (element.kind !== 'photoFrame') return [];
        const { frameId, boxScale, animation } = element;
        return [known.has(frameId) ? { frameId, boxScale, animation } : undefined];
    });
}

function framed<T extends { frame?: PartnerFrame }>(person: T, frame: PartnerFrame | undefined): T {
    const next = { ...person, frame };
    if (!frame) delete next.frame;
    return next;
}

function withPartnerFrames(couple: Extract<InvitationSection, { type: 'coupleProfiles' }>, source: ThemeLookSource | null): InvitationSection {
    const [first, second] = source ? photoFrames(source, 'coupleProfiles') : [];
    const { partnerA, partnerB } = couple.data;
    return { ...couple, data: { ...couple.data, partnerA: framed(partnerA, first), partnerB: framed(partnerB, second) } };
}

// The parents' photos in the theme's frames, unless they are the couple's.
function withParentFrames(parents: Extract<InvitationSection, { type: 'parentsPhoto' }>, source: ThemeLookSource | null): InvitationSection {
    const [first, second] = source ? photoFrames(source, 'parentsPhoto') : [];
    const { parentA, parentB } = parents.data;
    return { ...parents, data: { ...parents.data, parentA: framed(parentA, first), parentB: framed(parentB, second) } };
}

// A section whose drawing is the theme's: the next one's, or none, whichever the last theme left.
function withDrawing<T extends { decoration?: SectionDecoration }>(data: T, decoration: SectionDecoration | undefined): T {
    const next = { ...data, decoration };
    if (!decoration) delete next.decoration;
    return next;
}

const designs = (source: ThemeLookSource | null, type: SectionType) => Boolean(source?.sections.some((section) => section.type === type));

// The drawing over a baptism's godparents.
function withGodparentsLook(godparents: Extract<InvitationSection, { type: 'godparents' }>, source: ThemeLookSource | null): InvitationSection {
    if (designs(source, 'godparents')) return godparents;
    const theme = source?.sections.find((_, index) => isHandmadeGodparents(source.sections, index));
    const drawing = theme?.elements.find(isThemePicture);
    const decoration = drawing?.kind === 'image' ? { image: drawing.image, width: drawing.width } : undefined;
    return { ...godparents, data: withDrawing(godparents.data, decoration) };
}

// The originals name the sponsors without photos: the host's own Sponsors section takes their title's style and the
// drawing under them, unless the theme designed that section too.
function withSponsorsLook(sponsors: Extract<InvitationSection, { type: 'weddingSponsors' }>, source: ThemeLookSource | null): InvitationSection {
    if (designs(source, 'weddingSponsors')) return sponsors;
    const simple = source?.sections.find((section) => section.type === 'weddingSponsorsSimple');
    const { sponsorsTitle } = simple?.textStyles ?? {};
    return {
        ...sponsors,
        textStyles: { ...sponsors.textStyles, ...(sponsorsTitle && { sponsorsTitle }) },
        data: withDrawing(sponsors.data, simple?.type === 'weddingSponsorsSimple' ? simple.data.decoration : undefined),
    };
}

// The theme's schedule design on the host's Schedule block; the wall's has none.
function withScheduleLook(schedule: Extract<InvitationSection, { type: 'feedModule' }>, source: ThemeLookSource | null): InvitationSection {
    const sections = source?.sections ?? [];
    const version = sections.find((section) => section.type === 'feedModule' && section.data.module === 'schedule' && section.data.programStyle);
    const theme = version ?? sections.find((section) => section.type === 'programIcons') ?? sections.find((section) => section.type === 'program');
    const { titleStyle, programStyle } = theme ? scheduleStyles(theme) : {};
    const { module } = schedule.data;
    return { ...schedule, data: { module, ...(titleStyle && { titleStyle }), ...(programStyle && { programStyle }) } };
}

// The layout with the theme's title style and pictures on the cover, its frames on the couple's or the parents' photos, its look of the
// godparents and the sponsors, and its schedule design; source null (the wall): with none. Run it after the cover has its frame.
export function withThemeDesign(layout: InvitationDocument, source: ThemeLookSource | null): InvitationDocument {
    const couple = hasCouple(layout);
    const sections = layout.sections.map((section) => {
        if (section.type === 'parentsPhoto') return withParentFrames(section, couple ? null : source);
        if (section.type === 'godparents') return withGodparentsLook(section, couple ? null : source);
        if (section.type === 'feedCover') return withCoverLook(section, source);
        if (section.type === 'feedModule' && section.data.module === 'schedule') return withScheduleLook(section, source);
        if (section.type === 'weddingSponsors') return withSponsorsLook(section, source);
        return section.type === 'coupleProfiles' ? withPartnerFrames(section, source) : section;
    });
    return { ...layout, sections };
}
