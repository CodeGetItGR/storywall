import { describe, expect, it } from 'vitest';

import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { INVITATION_DEMO_HREF, invitationExtras, marqueeItems, screenPlace, stripThemes } from '@/lib/site/invitationPage';
import type { SitePrices } from '@/lib/site/prices';

const price = (label: string, from = false) => ({ amountMinor: 1, currency: 'EUR', label, from });
const PRICES: SitePrices = { products: {}, bundle: { now: price('€139'), before: '€164', saving: '€25', feedUpgrade: '€70' } };

describe('marqueeItems', () => {
    it('alternates occasions and what the invitation does, starting with weddings', () => {
        const items = marqueeItems('el', []);
        expect(items).toHaveLength(14);
        expect(items.map((item) => item.kind)).toEqual(Array.from({ length: 7 }, () => ['occasion', 'feature']).flat());
        expect(items[0].key).toBe('weddings');
    });

    it('links an occasion only when its page is live', () => {
        const hrefs = (live: Parameters<typeof marqueeItems>[1]) =>
            marqueeItems('en', live).flatMap((item) => (item.href ? [[item.key, item.href]] : []));
        expect(hrefs([])).toEqual([]);
        expect(hrefs(['WEDDING'])).toEqual([['weddings', '/weddings']]);
        expect(hrefs(['WEDDING', 'GENDER_REVEAL']).map(([key]) => key)).toEqual(['weddings', 'genderReveals']);
    });
});

describe('invitationExtras', () => {
    const addons = { qr: price('€59'), wishbook: price('€49', true) };

    it('prices Social Feed as the step up to all four, and the others as add-ons', () => {
        const extras = invitationExtras(PRICES, addons, { socialFeed: '/social-feed', qr: null, wishbook: null });
        expect(extras).toEqual([
            { key: 'socialFeed', amount: '+€70', from: false, href: '/social-feed' },
            { key: 'qr', amount: '+€59', from: false, href: null },
            { key: 'wishbook', amount: '+€49', from: true, href: null },
        ]);
    });

    it('has no amounts when the server gives none', () => {
        const extras = invitationExtras({ products: {}, bundle: null }, { qr: null, wishbook: null }, {});
        expect(extras.map(({ amount, href }) => [amount, href])).toEqual([
            [null, null],
            [null, null],
            [null, null],
        ]);
    });
});

describe('the live example', () => {
    it('opens the demo wedding invitation', () => {
        expect(INVITATION_DEMO_HREF).toBe('/demo/wedding/invitation');
    });
});

describe('screenPlace', () => {
    it('turns a pixel of a captured screen into a share of the phone it is drawn on', () => {
        expect(screenPlace({ x: 117, y: 234, width: 585, height: 1170 })).toEqual({ left: '10cqw', top: '20cqw', width: '50cqw', height: '100cqw' });
    });
});

describe('stripThemes', () => {
    const theme = (slug: string) => ({ slug }) as InvitationThemeCardDto;

    it('takes the first eight designs', () => {
        const themes = Array.from({ length: 10 }, (_, index) => theme(String(index)));
        expect(stripThemes(themes).map(({ slug }) => slug)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7']);
    });

    it('takes none when there are too few to fill the strip', () => {
        expect(stripThemes([theme('a'), theme('b'), theme('c')])).toEqual([]);
        expect(stripThemes([theme('a'), theme('b'), theme('c'), theme('d')])).toHaveLength(4);
    });
});
