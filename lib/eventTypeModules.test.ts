import { describe, expect, it } from 'vitest';

import { moduleChoicesFixture } from '@/components/admin/__fixtures__/moduleChoices';
import { alwaysThere, choiceChanges, choicesRequest, flipChoice, isInBothProducts, switchesOf, withFlips } from '@/lib/eventTypeModules';

const WEDDING = moduleChoicesFixture();
const keys = (items: { key: string }[]) => items.map(({ key }) => key);

describe('what is always there', () => {
    it('names the cover first and leaves the invitation itself out', () => {
        expect(keys(alwaysThere(WEDDING, 'invitation'))).toEqual([
            'feedCover',
            'invitation',
            'date',
            'schedule',
            'rsvp',
            'photo',
            'blank',
            'qr_cards',
        ]);
    });

    it("lists Social Feed's own", () => {
        expect(keys(alwaysThere(WEDDING, 'socialFeed'))).toEqual(['posts', 'gallery', 'wishbook', 'schedule', 'qr_cards']);
    });
});

describe('the switches', () => {
    it('keep their place whether they are on or off', () => {
        const before = keys(switchesOf(WEDDING, 'socialFeed'));
        const after = keys(
            switchesOf(
                moduleChoicesFixture({ socialFeed: { always: [], on: ['theme'], off: before.filter((key) => key !== 'theme') } }),
                'socialFeed',
            ),
        );
        expect(after).toEqual(before);
        expect(before.slice(0, 3)).toEqual(['rsvp', 'stories', 'playlist']);
    });

    it("have the invitation's sections before its modules", () => {
        const rows = switchesOf(WEDDING, 'invitation');
        expect(rows[0]).toEqual({ list: 'sections', key: 'coupleNames' });
        expect(rows.slice(-2)).toEqual([
            { list: 'invitation', key: 'wishlist' },
            { list: 'invitation', key: 'he_or_she' },
        ]);
    });

    it('put a key this page does not know last', () => {
        const more = moduleChoicesFixture({ socialFeed: { always: [], on: ['new_one', 'rsvp'], off: [] } });
        expect(keys(switchesOf(more, 'socialFeed'))).toEqual(['rsvp', 'new_one']);
    });
});

describe('changes', () => {
    const playlist = { list: 'socialFeed', key: 'playlist' } as const;

    it('are what differs from what is saved', () => {
        const flips = flipChoice(flipChoice([], playlist, false), { list: 'sections', key: 'faq' }, true);
        expect(choiceChanges(WEDDING, withFlips(WEDDING, flips))).toEqual({
            on: [{ list: 'sections', key: 'faq' }],
            off: [playlist],
        });
        expect(choicesRequest(withFlips(WEDDING, flips)).socialFeed).not.toContain('playlist');
    });

    it('are none after switching back', () => {
        const flips = flipChoice(flipChoice([], playlist, false), playlist, true);
        expect(choiceChanges(WEDDING, withFlips(WEDDING, flips))).toEqual({ on: [], off: [] });
    });

    it('are none when somebody else already saved the same', () => {
        const { on, always, off } = WEDDING.socialFeed;
        const since = moduleChoicesFixture({ socialFeed: { always, on: on.filter((key) => key !== 'playlist'), off: [...off, 'playlist'] } });
        expect(choiceChanges(since, withFlips(since, flipChoice([], playlist, false)))).toEqual({ on: [], off: [] });
    });

    it('touch one product only', () => {
        const wanted = withFlips(WEDDING, flipChoice([], { list: 'invitation', key: 'wishlist' }, false));
        expect(wanted.invitation).not.toContain('wishlist');
        expect(wanted.socialFeed).toContain('wishlist');
    });

    it('know what both products have', () => {
        expect(isInBothProducts(WEDDING, { list: 'invitation', key: 'wishlist' })).toBe(true);
        expect(isInBothProducts(WEDDING, { list: 'socialFeed', key: 'playlist' })).toBe(false);
        expect(isInBothProducts(WEDDING, { list: 'sections', key: 'gallery' })).toBe(false);
    });
});
