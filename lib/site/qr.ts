import type { Locale } from '@/i18n/config';
import type { EventTypeConvention } from '@/lib/api/types';
import { DEFAULT_DEMO_EVENT_TYPE_SLUG } from '@/lib/demo/demoEventTypes';
import { demoGuestPagePath } from '@/lib/demo/demoRouting';
import { siteOccasionLinks } from '@/lib/site/links';
import type { SitePrices } from '@/lib/site/prices';

// The table cards' section, which the hero links to.
export const QR_CARDS_ID = 'kartes';

// What the page's QR code opens: the page a guest gets after scanning, in the demo.
export const QR_GUEST_PAGE_HREF = demoGuestPagePath(DEFAULT_DEMO_EVENT_TYPE_SLUG, 'invite');

export function qrPicture(name: string): string {
    return `/site/qr/${name}.webp`;
}

// The events the page shows, in order.
const QR_EVENTS = [
    { key: 'WEDDING', picture: 'event-wedding' },
    { key: 'BAPTISM', picture: 'event-baptism' },
    { key: 'PRIVATE_PARTY', picture: 'event-party' },
    { key: 'GENDER_REVEAL', picture: 'event-gender-reveal' },
] as const;

export type QrEventKey = (typeof QR_EVENTS)[number]['key'];
export type QrEventTile = { key: QrEventKey; src: string; href: string | null };

export function qrEventTiles(locale: Locale, live: readonly EventTypeConvention[]): QrEventTile[] {
    const links = siteOccasionLinks(locale, live);
    return QR_EVENTS.map(({ key, picture }) => ({ key, src: qrPicture(picture), href: links.find((link) => link.key === key)?.href ?? null }));
}

// The moving strip under the hero, in order. Only the ones the site has a page for can become links.
export const QR_STRIP_OCCASIONS = [
    'WEDDING',
    'WEDDING_BAPTISM',
    'BAPTISM',
    'GENDER_REVEAL',
    'CIVIL_WEDDING',
    'CIVIL_PARTNERSHIP',
    'BIRTHDAY',
] as const;

// Where the photos sit in the captured album screen (public/site/screens/gallery-*), in its own pixels.
export const ALBUM_GRID = { top: { el: 1074, en: 1005 }, pitch: 531, cell: 496, lefts: [71, 603] } as const satisfies {
    top: Record<Locale, number>;
    [measure: string]: unknown;
};

// Whether the plans section has a card to show (SitePlans leaves itself out without one).
export function hasQrPlans({ products: { INVITATION, FEED, QR, WISHBOOK }, bundle }: SitePrices): boolean {
    return Boolean(INVITATION ?? FEED ?? QR ?? WISHBOOK ?? bundle);
}

// The table cards, and where each one's code goes (percent of the card).
export const QR_CARD_DESIGNS = [
    { key: 'roses', file: 'gold-roses', code: { left: '31.69%', top: '33.49%', width: '39.5%' } },
    { key: 'frame', file: 'gold-frame', code: { left: '29.18%', top: '33.75%', width: '39.71%' } },
    { key: 'olive', file: 'olive-branch', code: { left: '28.21%', top: '31.31%', width: '43.58%' } },
    { key: 'pampas', file: 'pampas', code: { left: '26.7%', top: '33.63%', width: '46.8%' } },
    { key: 'flowers', file: 'blue-flowers', code: { left: '26.71%', top: '33.9%', width: '46.58%' } },
] as const;

export type QrCardKey = (typeof QR_CARD_DESIGNS)[number]['key'];

// The wedding QR page's cards: the same five designs, printed in both languages.
export function qrCardPicture(key: QrCardKey, locale: Locale): string {
    const design = QR_CARD_DESIGNS.find((candidate) => candidate.key === key)!;
    return `/landing/qr-wedding/table-card-${design.file}-${locale}.webp`;
}

export const QR_DAY_TABS = ['WEDDING', 'BAPTISM'] as const;
export type QrDayTab = (typeof QR_DAY_TABS)[number];

export function qrDayPicture(tab: QrDayTab, step: number): string {
    return qrPicture(`day-${tab.toLowerCase()}-${step + 1}`);
}
