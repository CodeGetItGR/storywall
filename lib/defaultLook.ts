import type { EventDetailResponseDto, EventThemeDto } from '@/lib/api/types';
import { WALL_THEME_ID, wallThemeDesign } from '@/lib/feedLayout';
import { isReadyInvitation } from '@/lib/feedStarterSections';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { MediaResolver } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

// The look of a new event's invitation while the host has picked no theme (KAN-346,
// docs/superpowers/specs/2026-12-23-kan-346-default-look-design.md): a painted view in an arch, the event's own colours
// and a painted picture for each place. Never stored in the invitation, so new pictures reach every such event.

const PLACES = ['church', 'toast', 'cocktails', 'font', 'table', 'cake', 'university', 'pram', 'giftbox', 'villa'] as const;
type Place = (typeof PLACES)[number];

export type DefaultLookId = 'wedding' | 'baptism' | 'birthday' | 'graduation' | 'babyShower' | 'genderReveal' | 'evening';

export type DefaultLook = {
    // Also the key of the view's alt text (InvitationRenderer.defaultLookAlt).
    id: DefaultLookId;
    // The painted view in the arch, until the event has a cover photo.
    view: string;
    // The page's colour behind the top, fading to white.
    tint: string;
    // The rest is an ordinary theme, so the invitation's sections draw it as they draw any other.
    theme: ThemeDesign;
    // The addresses of the theme's pictures.
    media: MediaResolver;
};

type Palette = { text: string; line: string; band: string; tint: string };

const placeId = (place: Place) => `default-look-${place}`;
const PLACE_URLS = new Map<string, string>(PLACES.map((place) => [placeId(place), `/default-look/place-${place}.webp`]));
const placeMedia: MediaResolver = (mediaId) => PLACE_URLS.get(mediaId);

// The place pictures are drawn about 200px wide (the Places section's own icons are 110px).
const PLACE_SCALE = 1.82;

// places: the main place, the second and the third.
function look(id: DefaultLookId, view: string, [main, second, third]: readonly [Place, Place, Place], { text, line, band, tint }: Palette): DefaultLook {
    const art = (place: Place) => ({ image: { mediaId: placeId(place) }, scale: PLACE_SCALE, animation: 'none' as const });
    const plain = wallThemeDesign(null);
    return {
        id,
        view: `/default-look/view-${view}.webp`,
        tint,
        theme: {
            ...plain,
            art: { ceremonyIcon: art(main), receptionIcon: art(second), welcomeIcon: art(third) },
            colors: { primary: line, secondary: band, text, buttonBg: text, buttonText: '#ffffff' },
            // The two fonts are a pairing: titles left on the theme's font are in the title one.
            typographyPresetId: 'default-look',
            // The app's own Alegreya, under the name the text editor's font list knows.
            fonts: { ...plain.fonts, title: 'Alegreya,var(--font-alegreya),serif' },
        },
        media: placeMedia,
    };
}

export const DEFAULT_LOOKS: Record<DefaultLookId, DefaultLook> = {
    wedding: look('wedding', 'wedding', ['church', 'toast', 'cocktails'], { text: '#6b3f24', line: '#c08a55', band: '#fce9d8', tint: '#fdeedd' }),
    baptism: look('baptism', 'baptism', ['font', 'table', 'cocktails'], { text: '#27516c', line: '#6d9fc2', band: '#e2f0f8', tint: '#dfeef8' }),
    birthday: look('birthday', 'birthday', ['cake', 'cocktails', 'table'], { text: '#7a2f52', line: '#c9708a', band: '#fbe3e4', tint: '#efe3f5' }),
    graduation: look('graduation', 'graduation', ['university', 'toast', 'table'], { text: '#1f3f6b', line: '#b5924c', band: '#e6eff8', tint: '#dfebf8' }),
    babyShower: look('babyShower', 'babyshower', ['pram', 'table', 'cocktails'], { text: '#4d5a3c', line: '#a9a07a', band: '#eef1e6', tint: '#e9f0f0' }),
    genderReveal: look('genderReveal', 'genderreveal', ['giftbox', 'cocktails', 'table'], { text: '#4a4a86', line: '#c78fb0', band: '#f3e8f4', tint: '#e4edfa' }),
    evening: look('evening', 'evening', ['villa', 'cocktails', 'table'], { text: '#1f4a55', line: '#b98645', band: '#e7efec', tint: '#dbe9eb' }),
};

const LOOK_OF_TYPE = new Map<string, DefaultLookId>([
    ['WEDDING', 'wedding'],
    ['BAPTISM', 'baptism'],
    ['BIRTHDAY', 'birthday'],
    ['GRADUATION', 'graduation'],
    ['BABY_SHOWER', 'babyShower'],
    ['GENDER_REVEAL', 'genderReveal'],
]);

// Private party, social event and reunion share the evening look, as does any type added later.
export function defaultLookOf(eventType: string | null | undefined): DefaultLook {
    return DEFAULT_LOOKS[LOOK_OF_TYPE.get(eventType ?? '') ?? 'evening'];
}

// The page behind the top: the look's tint, through its light colour, to white.
export function defaultLookWash({ tint, theme }: DefaultLook): string {
    return `linear-gradient(${tint}, color-mix(in srgb, ${theme.colors.secondary} 42%, #ffffff) 300px, #ffffff 640px)`;
}

export type DefaultLookEvent = Pick<EventDetailResponseDto, 'eventType' | 'createdAt' | 'modules' | 'theme'>;

// The look of this invitation, or null where the host's own choice (any theme, or a page colour) or an older event keeps
// the page as it was. wallTheme: the event's theme as edit mode shows it, while the host tries one on.
export function defaultLookFor(
    event: DefaultLookEvent,
    document: Pick<InvitationDocument, 'themeId' | 'overrides'>,
    wallTheme: EventThemeDto | null = event.theme,
): DefaultLook | null {
    if (wallTheme || document.themeId !== WALL_THEME_ID || document.overrides.backgroundColor) return null;
    return isReadyInvitation(event) ? defaultLookOf(event.eventType) : null;
}
