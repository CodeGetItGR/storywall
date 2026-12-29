import { describe, expect, it } from 'vitest';

import type { PlanTierResponseDto } from '@/lib/api/types';
import { eventOwnPlan, eventPlanName } from '@/lib/ownPlan';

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

describe('eventPlanName', () => {
    const usage = { planTier: 'STORY', planTierName: 'Story' };

    it("is the listed plan's name", () => {
        expect(eventPlanName({ name: 'Start' }, usage)).toBe('Start');
    });

    it('is the name usage sends once the plan left the public list', () => {
        expect(eventPlanName(undefined, usage)).toBe('Story');
    });

    it('is the code while the backend sends no name, and empty before usage loads', () => {
        expect(eventPlanName(undefined, { planTier: 'STORY' })).toBe('STORY');
        expect(eventPlanName(null, null)).toBe('');
    });
});
