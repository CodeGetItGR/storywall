import type { EventTypeConvention } from '@/lib/api/types';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';

// The event types a design can belong to, in the order of the showcase's tabs.
export const SHOWCASE_EVENT_TYPES = [
    'WEDDING',
    'BAPTISM',
    'GENDER_REVEAL',
    'BABY_SHOWER',
    'BIRTHDAY',
    'SOCIAL_EVENT',
    'PRIVATE_PARTY',
    'REUNION',
    'GRADUATION',
] as const satisfies readonly EventTypeConvention[];
export type ShowcaseEventType = (typeof SHOWCASE_EVENT_TYPES)[number];

export type ShowcaseOccasion = { eventType: ShowcaseEventType; themes: InvitationThemeCardDto[] };

// One tab per event type that has a design.
export function showcaseOccasions(themes: readonly InvitationThemeCardDto[]): ShowcaseOccasion[] {
    return SHOWCASE_EVENT_TYPES.map((eventType) => ({ eventType, themes: themes.filter((theme) => theme.eventType === eventType) })).filter(
        (occasion) => occasion.themes.length > 0,
    );
}

// Positions in the list of occasions and in that occasion's designs.
export type ShowcasePick = { occasion: number; theme: number };

// The page's own event type first, when it has a design.
export function firstShowcasePick(occasions: readonly ShowcaseOccasion[], eventType: EventTypeConvention | null): ShowcasePick {
    return {
        occasion: Math.max(
            0,
            occasions.findIndex((occasion) => occasion.eventType === eventType),
        ),
        theme: 0,
    };
}

// The next design the showcase shows by itself: the next event type, at the design after the last one seen there.
// seen: how many designs of each event type were shown, by its position.
export function nextShowcasePick(
    occasions: readonly ShowcaseOccasion[],
    pick: ShowcasePick,
    seen: readonly number[],
): { pick: ShowcasePick; seen: number[] } {
    const nextSeen = occasions.map((_, index) => (index === pick.occasion ? pick.theme + 1 : (seen[index] ?? 0)));
    const occasion = (pick.occasion + 1) % occasions.length;
    return { pick: { occasion, theme: nextSeen[occasion] % occasions[occasion].themes.length }, seen: nextSeen };
}
