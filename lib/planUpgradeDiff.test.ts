import { describe, expect, it } from 'vitest';

import { COMBINATION_PLANS } from '@/lib/__fixtures__/eventPlans';
import { planRequirementsOf } from '@/lib/__fixtures__/planRequirements';
import type { PlanTierResponseDto } from '@/lib/api/types';
import { buildPlanUpgradeDiff } from '@/lib/planUpgradeDiff';

function makePlan(overrides: Partial<PlanTierResponseDto> = {}): PlanTierResponseDto {
    return {
        id: 'plan',
        code: 'PLAN',
        scope: 'EVENT',
        name: 'Plan',
        description: null,
        sortOrder: 0,
        isDefault: false,
        isAssignable: true,
        isPublic: true,
        isGiftable: true,
        storageBytes: 10_000,
        maxMembers: 100,
        priceAmountMinor: null,
        priceCurrency: 'EUR',
        billingPeriod: 'ONE_TIME',
        discountPercent: null,
        discountLabel: null,
        discountStartsAt: null,
        discountEndsAt: null,
        moduleKeys: ['gallery'],
        paidModules: [],
        moduleConfigs: null,
        eventTypeKey: 'WEDDING',
        sharedGroupKey: null,
        initialOptions: [],
        extensionOptions: [],
        requirements: planRequirementsOf(overrides.moduleKeys ?? ['gallery']),
        ...overrides,
    };
}

describe('buildPlanUpgradeDiff', () => {
    it('returns only changed limits and module additions', () => {
        const diff = buildPlanUpgradeDiff(
            makePlan({ moduleKeys: ['posts', 'gallery'] }),
            makePlan({ storageBytes: 50_000, maxMembers: 500, moduleKeys: ['posts', 'gallery', 'rsvp'] }),
        );

        expect(diff.limitChanges).toEqual([
            { key: 'storage', current: 10_000, target: 50_000 },
            { key: 'members', current: 100, target: 500 },
        ]);
        expect(diff.addedModuleKeys).toEqual(['rsvp']);
        expect(diff.removedModuleKeys).toEqual([]);
    });

    it('reports unlimited limits and removed modules accurately', () => {
        const diff = buildPlanUpgradeDiff(
            makePlan({ moduleKeys: ['posts', 'gallery', 'stories'] }),
            makePlan({ maxMembers: null, moduleKeys: ['posts', 'gallery'] }),
        );

        expect(diff.limitChanges).toContainEqual({ key: 'members', current: 100, target: null });
        expect(diff.removedModuleKeys).toEqual(['stories']);
    });

    it('says nothing about guests between plans that take none', () => {
        const diff = buildPlanUpgradeDiff(makePlan(), makePlan({ maxMembers: 500, moduleKeys: ['gallery', 'wishbook'] }));

        expect(diff.limitChanges).toEqual([]);
    });

    it('takes an invitation to a combination, and a combination to all four, without losing anything', () => {
        const plan = (code: string) => COMBINATION_PLANS.find((entry) => entry.code === code)!;
        const toCombination = buildPlanUpgradeDiff(plan('WEDDING_INVITATION'), plan('WEDDING_INVITATION_QR'));
        expect(toCombination).toMatchObject({ addedModuleKeys: ['gallery'], removedModuleKeys: [], limitChanges: [] });
        const toAll = buildPlanUpgradeDiff(plan('WEDDING_INVITATION_QR_BOOK'), plan('WEDDING_ALL_100'));
        expect(toAll.removedModuleKeys).toEqual([]);
        expect(toAll.limitChanges).toContainEqual({ key: 'members', current: 0, target: 100 });
    });

    it('counts every guest as added when the current plan takes none', () => {
        const diff = buildPlanUpgradeDiff(makePlan(), makePlan({ moduleKeys: ['posts', 'gallery'] }));

        expect(diff.limitChanges).toEqual([{ key: 'members', current: 0, target: 100 }]);
    });
});
