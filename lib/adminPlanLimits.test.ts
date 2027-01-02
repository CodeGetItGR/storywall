import { describe, expect, it } from 'vitest';

import { editedLimitValues, membersValue, NEW_PLAN_LIMITS, type PlanLimitsDraft, planLimitsOf, planLimitValues } from '@/lib/adminPlanLimits';

const GB = 1024 ** 3;

function limits(storage: Partial<PlanLimitsDraft['storage']>, members: Partial<PlanLimitsDraft['members']> = {}): PlanLimitsDraft {
    return { storage: { ...NEW_PLAN_LIMITS.storage, ...storage }, members: { ...NEW_PLAN_LIMITS.members, ...members } };
}

describe('planLimitValues', () => {
    it('sends nothing for a limit that is not picked, and counts a new one in GB', () => {
        expect(planLimitValues(NEW_PLAN_LIMITS, true)).toEqual({ storageBytes: undefined, maxMembers: undefined });
        expect(NEW_PLAN_LIMITS.storage.unit).toBe('GB');
    });

    it('sends null for unlimited and the number for up to', () => {
        expect(planLimitValues(limits({ limited: false }, { limited: false }), true)).toEqual({ storageBytes: null, maxMembers: null });
        expect(planLimitValues(limits({ limited: true, amount: '1.5' }, { limited: true, amount: '80' }), true)).toEqual({
            storageBytes: 1.5 * GB,
            maxMembers: 80,
        });
    });

    it.each(['', '0', '-1', 'x'])('sends nothing for an amount of "%s"', (amount) => {
        expect(planLimitValues(limits({ limited: true, amount }, { limited: true, amount }), true)).toEqual({
            storageBytes: undefined,
            maxMembers: undefined,
        });
    });

    it('sends no members for a plan that takes no guests', () => {
        expect(planLimitValues(limits({ limited: false }, { limited: true, amount: '80' }), false)).toEqual({
            storageBytes: null,
            maxMembers: undefined,
        });
    });
});

describe('membersValue', () => {
    it('takes whole numbers above 0', () => {
        expect(membersValue({ limited: true, amount: '80' })).toBe(80);
        expect(membersValue({ limited: true, amount: '1.5' })).toBeUndefined();
        expect(membersValue({ limited: true, amount: '0' })).toBeUndefined();
        expect(membersValue({ limited: false, amount: '80' })).toBeNull();
        expect(membersValue(NEW_PLAN_LIMITS.members)).toBeUndefined();
    });
});

describe('planLimitsOf', () => {
    it('opens on the saved limits', () => {
        expect(planLimitsOf({ storageBytes: 5 * GB, maxMembers: 80 })).toEqual({
            storage: { limited: true, amount: '5', unit: 'GB' },
            members: { limited: true, amount: '80' },
        });
        expect(planLimitsOf({ storageBytes: null, maxMembers: null })).toEqual({
            storage: { limited: false, amount: '', unit: 'GB' },
            members: { limited: false, amount: '' },
        });
    });
});

describe('editedLimitValues', () => {
    // Shows as 1.33 GB, which is fewer bytes.
    const plan = { storageBytes: 1_431_655_765, maxMembers: 80, moduleKeys: ['posts'] };

    it('keeps the exact bytes of a storage limit nobody touched', () => {
        expect(editedLimitValues(plan, planLimitsOf(plan))).toEqual({ storageBytes: 1_431_655_765, maxMembers: 80 });
    });

    it('sends a new amount', () => {
        const { members, storage } = planLimitsOf(plan);
        expect(editedLimitValues(plan, { members, storage: { ...storage, amount: '2' } }).storageBytes).toBe(2 * GB);
        expect(editedLimitValues(plan, { members, storage: { ...storage, limited: false } }).storageBytes).toBeNull();
    });

    it('leaves the members of a plan without Posts alone', () => {
        expect(editedLimitValues({ ...plan, moduleKeys: ['gallery'] }, planLimitsOf(plan)).maxMembers).toBeUndefined();
    });
});
