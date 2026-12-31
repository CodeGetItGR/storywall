import { describe, expect, it } from 'vitest';

import { eventPlan, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { PriceBreakdown, UpgradeCoverageOptionDto, UpgradeOptionResponseDto } from '@/lib/api/types';
import {
    firstUpgradeWith,
    hasMoreThan,
    linkedUpgradeDuration,
    pickedUpgradeDuration,
    takesMoreGuests,
    upgradeDurations,
    upgradeGroups,
} from '@/lib/upgradeOptions';

function makeDuration(overrides: Partial<UpgradeCoverageOptionDto> = {}): UpgradeCoverageOptionDto {
    return {
        coverageOptionId: 'plus-6',
        months: 6,
        monthsAdded: 0,
        gapAmountMinor: 3_000,
        payableAmountMinor: 2_700,
        breakdown: {} as PriceBreakdown,
        ...overrides,
    };
}

const entry: UpgradeOptionResponseDto = {
    planTierCode: 'PLUS',
    planTierName: 'Plus',
    currency: 'EUR',
    options: [
        makeDuration({ coverageOptionId: 'plus-12', months: 12, monthsAdded: 6, gapAmountMinor: 5_000, payableAmountMinor: 4_500 }),
        makeDuration(),
    ],
    discountPercent: 10,
    discountLabel: 'Spring offer',
    requirements: { takesGuests: true, needsSchedule: true, needsVenue: true },
};

describe('upgradeDurations', () => {
    it('lists the durations shortest first', () => {
        expect(upgradeDurations(entry).map((duration) => duration.coverageOptionId)).toEqual(['plus-6', 'plus-12']);
    });
});

describe('pickedUpgradeDuration', () => {
    it('returns the picked duration', () => {
        expect(pickedUpgradeDuration(entry, 'plus-12')?.monthsAdded).toBe(6);
    });

    it('falls back to the shortest when nothing, or something no longer offered, is picked', () => {
        expect(pickedUpgradeDuration(entry, undefined)?.coverageOptionId).toBe('plus-6');
        expect(pickedUpgradeDuration(entry, 'plus-24')?.coverageOptionId).toBe('plus-6');
    });
});

describe('firstUpgradeWith', () => {
    const plans = [
        eventPlan('ALL_100', ['posts'], { maxMembers: 100, storageBytes: 30 }),
        eventPlan('FEED_200', ['posts'], { maxMembers: 200, storageBytes: 20 }),
        eventPlan('OPEN', ['posts'], { maxMembers: null, storageBytes: null }),
    ];
    const offer = (...codes: string[]) => codes.map((planTierCode) => ({ ...entry, planTierCode }));

    it("takes the first of the server's upgrades that has more of what is full", () => {
        const options = offer('ALL_100', 'FEED_200', 'OPEN');
        expect(firstUpgradeWith(options, plans, (plan) => hasMoreThan(plan.maxMembers, 100))?.plan.code).toBe('FEED_200');
        expect(firstUpgradeWith(options, plans, (plan) => hasMoreThan(plan.storageBytes, 10))?.plan.code).toBe('ALL_100');
    });

    it('counts no limit as more', () => {
        expect(firstUpgradeWith(offer('ALL_100', 'OPEN'), plans, (plan) => hasMoreThan(plan.maxMembers, 100))?.plan.code).toBe('OPEN');
    });

    it('never counts a plan that takes no guests as room for more', () => {
        const lite = eventPlan('QR', ['gallery'], { maxMembers: null, requirements: { takesGuests: false, needsSchedule: true, needsVenue: false } });
        expect(takesMoreGuests(lite, 100)).toBe(false);
        expect(takesMoreGuests(plans[1], 100)).toBe(true);
        expect(takesMoreGuests(plans[1], 200)).toBe(false);
        expect(takesMoreGuests(plans[2], 100)).toBe(true);
    });

    it('is nothing when no upgrade has more, or its plan is unknown', () => {
        expect(firstUpgradeWith(offer('ALL_100'), plans, (plan) => hasMoreThan(plan.maxMembers, 100))).toBeUndefined();
        expect(firstUpgradeWith(offer('GONE'), plans, () => true)).toBeUndefined();
        expect(firstUpgradeWith([], plans, () => true)).toBeUndefined();
    });
});

describe('upgradeGroups', () => {
    const targets = (...codes: string[]) =>
        codes.map((planTierCode) => ({ entry: { ...entry, planTierCode }, plan: TABLE_PLANS.find(({ code }) => code === planTierCode) ?? null }));
    const listed = (...codes: string[]) =>
        upgradeGroups(targets(...codes)).map(({ id, sizes }) => [id, ...sizes.map((size) => size.entry.planTierCode)]);

    it('puts the numbers of guests of one product on one card, from the smallest, in the order given', () => {
        expect(listed('WEDDING_ALL_300', 'WEDDING_FEED_200', 'WEDDING_ALL_200', 'WEDDING_FEED_300')).toEqual([
            ['ALL', 'WEDDING_ALL_200', 'WEDDING_ALL_300'],
            ['FEED', 'WEDDING_FEED_200', 'WEDDING_FEED_300'],
        ]);
    });

    it('keeps every other plan on a card of its own, one the site does not know too', () => {
        expect(listed('WEDDING_QR', 'GONE', 'WEDDING_FEED_100')).toEqual([
            ['WEDDING_QR', 'WEDDING_QR'],
            ['GONE', 'GONE'],
            ['FEED', 'WEDDING_FEED_100'],
        ]);
        const old = ['OLD_A', 'OLD_B'].map((code, index) => ({
            entry: { ...entry, planTierCode: code },
            plan: eventPlan(code, ['posts'], { maxMembers: 100 * (index + 1) }),
        }));
        expect(upgradeGroups(old)).toHaveLength(2);
    });
});

describe('linkedUpgradeDuration', () => {
    it('returns the linked duration', () => {
        expect(linkedUpgradeDuration(entry, 'plus-12')?.payableAmountMinor).toBe(4_500);
    });

    it('starts on the shortest when the link names none', () => {
        expect(linkedUpgradeDuration(entry, null)?.coverageOptionId).toBe('plus-6');
    });

    it('resolves to nothing when the linked duration is no longer offered', () => {
        expect(linkedUpgradeDuration(entry, 'plus-24')).toBeNull();
    });
});
