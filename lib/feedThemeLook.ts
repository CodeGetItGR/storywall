import type { FeedFrame } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { RenderContext, ThemeLook, ThemeSlot } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';

// How an invitation draws the theme's own design (docs/superpowers/specs/2026-12-22-finished-look-design.md):
// each section on the background its theme gives it (stored by lib/feedThemes), and the ones the theme says nothing
// about, or that would repeat their neighbour's picture, on a background neither neighbour has.

const SLOTS: readonly ThemeSlot[] = ['content', 'top', 'extra'];

// The host picked this theme since the finished look: the switch (lib/feedThemeLookPlan.ts) always stores a title style on
// the cover, an empty one when the theme has none. An older event draws its theme's design only then, so a theme saved
// before it keeps the page its guests know until it is picked again (owner, 2026-12-23).
export function hasThemeDesign({ sections }: Pick<InvitationDocument, 'sections'>): boolean {
    return sections.some((section) => section.type === 'feedCover' && section.data.titleStyle !== undefined);
}

// What a section is drawn on, as far as it is known: a theme background, a colour or a picture; undefined for "auto".
function knownLook({ type, style: { background } }: InvitationSection): string | undefined {
    if (background.kind === 'image') return 'image';
    if (background.kind === 'color') return background.color === 'transparent' ? undefined : (background.color ?? 'color');
    if (background.slot !== 'auto') return background.slot;
    return type === 'top' ? 'top' : undefined;
}

// The theme's backgrounds that look different from each other. A theme with one picture or none alternates its two colours.
function distinctSlots(theme: ThemeDesign): readonly ThemeSlot[] {
    const seen = new Set<string>();
    const pictured = SLOTS.filter((slot) => {
        const { desktop, mobile } = theme.backgrounds[slot];
        const id = (desktop ?? mobile)?.mediaId;
        if (!id || seen.has(id)) return false;
        seen.add(id);
        return true;
    });
    return pictured.length > 1 ? pictured : ['content', 'top'];
}

// Two sections on one picture each show it from its start, so a line shows where they meet. A plain colour has none.
function samePicture(theme: ThemeDesign, a: string | undefined, b: string | undefined): boolean {
    const idOf = (look: string | undefined) => {
        const slot = SLOTS.find((name) => name === look);
        const background = slot && theme.backgrounds[slot];
        return (background?.desktop ?? background?.mobile)?.mediaId;
    };
    const id = idOf(a);
    return id !== undefined && id === idOf(b);
}

// The background of each "auto" section, and of each section that would repeat the picture of the one above it: the themes
// were designed with sections between them that this invitation may not have. drawn: the sections on the page, top to bottom.
export function resolveAutoSlots(drawn: readonly InvitationSection[], theme: ThemeDesign): ReadonlyMap<string, ThemeSlot> {
    const slots = distinctSlots(theme);
    const resolved = new Map<string, ThemeSlot>();
    let previous: string | undefined;
    drawn.forEach((section, index) => {
        const known = knownLook(section);
        const repeats = samePicture(theme, known, previous);
        const free = slots.filter((slot) => slot !== previous && !(repeats && samePicture(theme, slot, previous)));
        if (known !== undefined && (!repeats || free.length === 0)) {
            previous = known;
            return;
        }
        const next = drawn[index + 1] && knownLook(drawn[index + 1]);
        const slot = free.find((item) => item !== next) ?? free[0];
        resolved.set(section.id, slot);
        previous = slot;
    });
    return resolved;
}

function writtenColors(section: InvitationSection): string[] {
    const cover = section.type === 'feedCover' ? [section.data.titleStyle?.color] : [];
    const elements = section.elements.map((element) => (element.kind === 'text' ? element.style.color : undefined));
    return [...cover, ...Object.values(section.textStyles).map((style) => style?.color), ...elements].filter((color): color is string => Boolean(color));
}

// The colour most of the theme's texts have on each of its backgrounds.
export function slotTextColors(document: Pick<InvitationDocument, 'sections'>): Partial<Record<ThemeSlot, string>> {
    const result: Partial<Record<ThemeSlot, string>> = {};
    for (const slot of SLOTS) {
        const counts = new Map<string, number>();
        for (const section of document.sections) {
            if (knownLook(section) !== slot) continue;
            for (const color of writtenColors(section)) counts.set(color, (counts.get(color) ?? 0) + 1);
        }
        const [most] = [...counts].sort((a, b) => b[1] - a[1]);
        if (most) result[slot] = most[0];
    }
    return result;
}

// What the theme's design changes in the feed's render context: the theme's backgrounds in place of the page's,
// and the text colours that go with them. plain: the theme's own context, as a published invitation has it.
export function feedThemeLook(
    plain: RenderContext,
    document: InvitationDocument,
    { cover, middle, rsvp }: Pick<FeedFrame, 'cover' | 'middle' | 'rsvp'>,
    tones: Pick<ThemeLook, 'slotTone' | 'measuring'> = {},
): Partial<RenderContext> {
    const drawn = [cover, ...middle, ...(rsvp ? [rsvp] : [])];
    return {
        textColor: plain.textColor,
        themeTextColor: plain.themeTextColor,
        hostTextColor: plain.hostTextColor,
        pageBackdrop: undefined,
        ownBackgrounds: undefined,
        themeLook: { autoSlots: resolveAutoSlots(drawn, plain.theme), slotText: slotTextColors(document), ...tones },
    };
}

const ON_WHITE = { kind: 'theme', slot: 'top' } as const;

// The same for the default look (KAN-346), whose design has colours only: the cover on the page, so the first section
// after it is on the light colour.
export function defaultThemeLook(
    plain: RenderContext,
    document: InvitationDocument,
    { cover, middle, rsvp }: Pick<FeedFrame, 'cover' | 'middle' | 'rsvp'>,
): Partial<RenderContext> {
    const onPage = { ...cover, style: { ...cover.style, background: ON_WHITE } };
    const look = feedThemeLook(plain, document, { cover: onPage, middle, rsvp });
    return { ...look, themeLook: look.themeLook && { ...look.themeLook, isDefault: true } };
}
