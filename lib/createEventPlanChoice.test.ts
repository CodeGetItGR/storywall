import { describe, expect, it } from 'vitest';

import { PRODUCTION_PLANS, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { PlanTierResponseDto } from '@/lib/api/types';
import { asksGuestCount, compareLine, guestChips, joinFeatureNames, planBefore, planCardSummary, planHighlights } from '@/lib/createEventPlanChoice';

function plan(code: string, sortOrder: number, maxMembers: number | null, moduleKeys: string[]) {
    return { code, name: code, sortOrder, maxMembers, moduleKeys } as unknown as PlanTierResponseDto;
}

const START = plan('START', 1, 150, ['posts', 'gallery', 'qr_cards', 'playlist', 'schedule']);
const STORY = plan('STORY', 2, 300, ['posts', 'gallery', 'qr_cards', 'playlist', 'schedule', 'stories', 'rsvp', 'wishbook', 'member_roles']);
const SIGNATURE = plan('SIGNATURE', 3, 2500, STORY.moduleKeys);
const LITE_REQUIREMENTS = { takesGuests: false, needsSchedule: false, needsVenue: false };
const WISHBOOK = { ...plan('WISHBOOK', 0, 10, ['wishbook']), requirements: LITE_REQUIREMENTS } as PlanTierResponseDto;
const QR = { ...plan('QR', 0, 20, ['gallery']), requirements: LITE_REQUIREMENTS } as PlanTierResponseDto;

describe('asksGuestCount', () => {
    it('asks for a full plan, and before a plan is picked', () => {
        expect(asksGuestCount(STORY)).toBe(true);
        expect(asksGuestCount(null)).toBe(true);
    });

    it('never asks for a lite plan', () => {
        expect(asksGuestCount(WISHBOOK)).toBe(false);
    });
});

describe('planCardSummary', () => {
    it('names the guests and the storage of a full plan', () => {
        expect(planCardSummary(STORY, 'Up to 300 guests', '25 GB')).toBe('Up to 300 guests · 25 GB');
    });

    it('names only the storage of a lite plan', () => {
        expect(planCardSummary(WISHBOOK, 'Up to 10 guests', '5 GB')).toBe('5 GB');
    });
});

describe('guestChips', () => {
    it('gives "up to" for every plan but the largest, which gets "more than" the one before', () => {
        expect(guestChips([STORY, SIGNATURE, START])).toEqual([
            { planCode: 'START', kind: 'upTo', count: 150 },
            { planCode: 'STORY', kind: 'upTo', count: 300 },
            { planCode: 'SIGNATURE', kind: 'moreThan', count: 300 },
        ]);
    });

    it('skips a plan with no guest limit, and the largest when the one before has none', () => {
        const open = plan('OPEN', 1, null, []);
        expect(guestChips([open, plan('BIG', 2, 500, [])])).toEqual([]);
        expect(guestChips([START, plan('OPEN', 2, null, [])])).toEqual([
            { planCode: 'START', kind: 'upTo', count: 150 },
            { planCode: 'OPEN', kind: 'moreThan', count: 150 },
        ]);
    });

    it('gives no chips for a single plan', () => {
        expect(guestChips([START])).toEqual([]);
    });

    it('gives a lite plan no chip, even when only lite plans are offered', () => {
        expect(guestChips([START, WISHBOOK, STORY])).toEqual([
            { planCode: 'START', kind: 'upTo', count: 150 },
            { planCode: 'STORY', kind: 'moreThan', count: 150 },
        ]);
        expect(guestChips([QR, WISHBOOK])).toEqual([]);
    });
});

describe('planHighlights', () => {
    it('shows up to three modules the plan adds over the previous one, in the type order', () => {
        expect(planHighlights(STORY, START, 'WEDDING')).toEqual(['wishbook', 'rsvp', 'stories']);
    });

    it('shows the first plan its own top three', () => {
        expect(planHighlights(START, undefined, 'WEDDING')).toEqual(['gallery', 'qr_cards', 'playlist']);
    });

    it('is empty when nothing is added', () => {
        expect(planHighlights(SIGNATURE, STORY, 'WEDDING')).toEqual([]);
    });
});

describe('the invitation among the tiles', () => {
    const all = TABLE_PLANS.find((entry) => entry.code === 'WEDDING_ALL_200')!;

    it('comes first when the plan has it, within the same three', () => {
        const tiles = planHighlights(all, undefined, 'WEDDING');
        expect(tiles[0]).toBe('save_my_date');
        expect(tiles).toHaveLength(3);
        expect(planHighlights(TABLE_PLANS[0], undefined, 'WEDDING')).toEqual(['save_my_date', 'qr_cards']);
    });

    it('is left out when the plan before has it too', () => {
        expect(planHighlights(all, all, 'WEDDING')).toEqual([]);
    });
});

describe('planBefore', () => {
    it('is the plan before in the same product', () => {
        const plans = PRODUCTION_PLANS.filter((entry) => entry.eventTypeKey === 'WEDDING');
        expect(planBefore(plans, plans[1].code)).toBe(plans[0]);
        expect(planBefore(plans, plans[0].code)).toBeUndefined();
    });

    // Sizes of a price table differ in guests and storage alone, so each lists what it has.
    it('is nothing for a price table plan', () => {
        const feeds = TABLE_PLANS.filter((entry) => entry.product === 'FEED');
        expect(planBefore(feeds, feeds[1].code)).toBeUndefined();
    });
});

describe('compareLine', () => {
    it('lists the first plan features, with "and more" past three', () => {
        expect(compareLine(START, undefined, 'WEDDING')).toEqual({ kind: 'own', keys: ['gallery', 'qr_cards', 'playlist'], more: true });
    });

    it('says what a later plan adds, or that it adds nothing', () => {
        expect(compareLine(STORY, START, 'WEDDING')).toEqual({ kind: 'plus', keys: ['wishbook', 'rsvp', 'stories'] });
        expect(compareLine(SIGNATURE, STORY, 'WEDDING')).toEqual({ kind: 'same' });
    });
});

describe('joinFeatureNames', () => {
    it('joins names with commas', () => {
        expect(joinFeatureNames(['Gallery', 'Posts', 'Wishbook'])).toBe('Gallery, Posts, Wishbook');
    });

    it('drops the comma after a name that ends in a question mark', () => {
        expect(joinFeatureNames(['Boy or girl?', 'Collection', 'Wishbook'])).toBe('Boy or girl? Collection, Wishbook');
        expect(joinFeatureNames(['Αγόρι ή κορίτσι;', 'Συλλογή', 'Βιβλίο Ευχών'])).toBe('Αγόρι ή κορίτσι; Συλλογή, Βιβλίο Ευχών');
        expect(joinFeatureNames(['Αγόρι ή κορίτσι;', 'Συλλογή'])).toBe('Αγόρι ή κορίτσι; Συλλογή');
    });

    it('handles one name and none', () => {
        expect(joinFeatureNames(['Gallery'])).toBe('Gallery');
        expect(joinFeatureNames([])).toBe('');
    });
});
