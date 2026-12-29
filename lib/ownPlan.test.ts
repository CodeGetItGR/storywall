import { describe, expect, it } from 'vitest';

import type { PlanTierResponseDto } from '@/lib/api/types';
import { eventOwnPlan } from '@/lib/ownPlan';

const plan = (code: string, scope: 'EVENT' | 'ACCOUNT' = 'EVENT') => ({ id: `${scope}-${code}`, code, scope }) as PlanTierResponseDto;

describe('eventOwnPlan', () => {
    it('is the plan billing names, even when the public list has left it out', () => {
        const hidden = plan('HIDDEN');
        expect(eventOwnPlan([plan('START')], { planTierCode: 'HIDDEN', plan: hidden })).toBe(hidden);
    });

    it('is looked up by code when billing sends no plan, as an older backend does', () => {
        const start = plan('START');
        expect(eventOwnPlan([plan('START', 'ACCOUNT'), start], { planTierCode: 'START' })).toBe(start);
        expect(eventOwnPlan([start], { planTierCode: 'START', plan: null })).toBe(start);
    });

    it('is null when neither knows it, and before billing loads', () => {
        expect(eventOwnPlan([plan('START')], { planTierCode: 'HIDDEN' })).toBeNull();
        expect(eventOwnPlan([plan('START')], undefined)).toBeNull();
    });
});
