import type { Locale } from '@/i18n/config';
import type { EventTypeConvention } from '@/lib/api/types';
import { DEFAULT_DEMO_EVENT_TYPE_SLUG } from '@/lib/demo/demoEventTypes';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import type { InvitationAddonPrices } from '@/lib/site/invitationAddons';
import { siteOccasionLinks } from '@/lib/site/links';
import type { SitePrices } from '@/lib/site/prices';

// The "live example": the demo wedding's invitation, as a guest sees it.
export const INVITATION_DEMO_HREF = `/demo/${DEFAULT_DEMO_EVENT_TYPE_SLUG}/invitation`;

export const INVITATION_SECTION = { features: 'features', rsvp: 'rsvp', price: 'times', extras: 'premium' } as const;

// The strip under the hero. Each key is a word in SiteInvitation.marquee; the event type is the page an occasion opens.
const MARQUEE_OCCASIONS = [
    { key: 'weddings', eventType: 'WEDDING' },
    { key: 'baptisms', eventType: 'BAPTISM' },
    { key: 'genderReveals', eventType: 'GENDER_REVEAL' },
    { key: 'weddingBaptism' },
    { key: 'civilWeddings' },
    { key: 'civilPartnerships' },
    { key: 'birthdays' },
] as const satisfies readonly { key: string; eventType?: EventTypeConvention }[];
const MARQUEE_FEATURES = ['noApp', 'rsvp', 'freeUntilPublish', 'scheduleMaps', 'liveUpdates', 'months', 'oneLink'] as const;

export type MarqueeItem = {
    key: (typeof MARQUEE_OCCASIONS)[number]['key'] | (typeof MARQUEE_FEATURES)[number];
    kind: 'occasion' | 'feature';
    href: string | null;
};

// live: the event types whose page renders right now.
export function marqueeItems(locale: Locale, live: readonly EventTypeConvention[]): MarqueeItem[] {
    const links = siteOccasionLinks(locale, live);
    return MARQUEE_OCCASIONS.flatMap((occasion, index): MarqueeItem[] => [
        {
            key: occasion.key,
            kind: 'occasion',
            href: 'eventType' in occasion ? (links.find(({ key }) => key === occasion.eventType)?.href ?? null) : null,
        },
        { key: MARQUEE_FEATURES[index], kind: 'feature', href: null },
    ]);
}

export type InvitationExtraKey = 'socialFeed' | 'qr' | 'wishbook';
// amount: what it adds to the invitation's price. href null: its page isn't live, so no "see more".
export type InvitationExtra = { key: InvitationExtraKey; amount: string | null; from: boolean; href: string | null };

export function invitationExtras(
    prices: SitePrices,
    addons: InvitationAddonPrices,
    hrefs: Partial<Record<InvitationExtraKey, string | null>>,
): InvitationExtra[] {
    const upgrade = prices.bundle?.feedUpgrade;
    const extra = (key: InvitationExtraKey, label?: string | null, from = false): InvitationExtra => ({
        key,
        amount: label ? `+${label}` : null,
        from,
        href: hrefs[key] ?? null,
    });
    return [
        extra('socialFeed', upgrade),
        extra('qr', addons.qr?.label, addons.qr?.from),
        extra('wishbook', addons.wishbook?.label, addons.wishbook?.from),
    ];
}

const SCREEN_WIDTH = 1170;
const share = (pixels: number) => `${+((pixels / SCREEN_WIDTH) * 100).toFixed(3)}cqw`;

// Where something stands on a captured screen (1170 pixels wide), as a share of the width it is drawn at.
export function screenPlace({ height, width, x, y }: { height: number; width: number; x: number; y: number }) {
    return { left: share(x), top: share(y), width: share(width), height: share(height) };
}

const STRIP_MIN = 4;
const STRIP_MAX = 8;

// The designs of the moving strip. None when they are too few to fill it: the page then shows its own pictures.
export function stripThemes(themes: readonly InvitationThemeCardDto[]): readonly InvitationThemeCardDto[] {
    return themes.length < STRIP_MIN ? [] : themes.slice(0, STRIP_MAX);
}
