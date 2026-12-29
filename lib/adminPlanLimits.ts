import { storageBytesToInput, storageInputToBytes, type StorageUnit } from '@/lib/adminPlanForm';
import type { PlanTierResponseDto } from '@/lib/api/types';

// One limit as the admin picks it. `limited` is null until "Up to" or "Unlimited" is picked.
export type LimitDraft = { limited: boolean | null; amount: string };

export type PlanLimitsDraft = { storage: LimitDraft & { unit: StorageUnit }; members: LimitDraft };

// What a request carries: null is unlimited, undefined leaves the limit out.
export type PlanLimitValues = { storageBytes?: number | null; maxMembers?: number | null };

export const NEW_PLAN_LIMITS: PlanLimitsDraft = {
    storage: { limited: null, amount: '', unit: 'GB' },
    members: { limited: null, amount: '' },
};

export function planLimitsOf(plan: Pick<PlanTierResponseDto, 'storageBytes' | 'maxMembers'>): PlanLimitsDraft {
    return {
        storage: { limited: plan.storageBytes !== null, ...storageBytesToInput(plan.storageBytes) },
        members: { limited: plan.maxMembers !== null, amount: plan.maxMembers === null ? '' : String(plan.maxMembers) },
    };
}

function limitValue({ limited, amount }: LimitDraft, parse: (amount: string) => number | null): number | null | undefined {
    if (limited === null) return undefined;
    if (!limited) return null;
    const value = parse(amount);
    return value !== null && value > 0 ? value : undefined;
}

function wholeNumber(amount: string): number | null {
    const value = Number(amount);
    return Number.isInteger(value) ? value : null;
}

// The Members limit alone: null is unlimited, undefined is not picked or not a number to save.
export function membersValue(members: LimitDraft): number | null | undefined {
    return limitValue(members, wholeNumber);
}

export function planLimitValues({ storage, members }: PlanLimitsDraft, takesGuests: boolean): PlanLimitValues {
    return {
        storageBytes: limitValue(storage, (amount) => storageInputToBytes(amount, storage.unit)),
        // Without Posts an event takes no guests, so the number means nothing and stays as it is.
        maxMembers: takesGuests ? membersValue(members) : undefined,
    };
}

// The plan editor's limits. The storage field rounds to two decimals, so an untouched one keeps the plan's exact bytes.
export function editedLimitValues(
    plan: Pick<PlanTierResponseDto, 'storageBytes' | 'maxMembers' | 'moduleKeys'>,
    limits: PlanLimitsDraft,
): PlanLimitValues {
    const { limited, amount, unit } = planLimitsOf(plan).storage;
    const { storage } = limits;
    const untouched = storage.limited === limited && storage.amount === amount && storage.unit === unit;
    const values = planLimitValues(limits, plan.moduleKeys.includes('posts'));
    return untouched ? { ...values, storageBytes: plan.storageBytes } : values;
}
