import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCreateEventPlanGroups } from '@/hooks/useCreateEventPlanGroups';
import { eventPlan } from '@/lib/__fixtures__/eventPlans';

const form = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

vi.mock('next-intl', () => ({ useLocale: () => 'en', useTranslations: () => (key: string) => key }));
vi.mock('@/providers/createEvent/CreateEventFormContext', () => ({ useCreateEventForm: () => form.current }));
vi.mock('@/hooks/useAppConfig', () => ({ useMemberRoleCatalog: () => ({}) }));
vi.mock('@/hooks/usePlanMarketingCopy', () => {
    const copy = { planName: (plan: { name: string }) => plan.name, guestsUpTo: String, moduleWithDetail: String, everythingIn: String };
    const moduleName = (key: string) => key;
    return { usePlanMarketingCopy: () => ({ copy, moduleName }) };
});

beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-30T10:00:00Z') }));
afterEach(() => vi.useRealTimers());

describe('useCreateEventPlanGroups', () => {
    it('changes the price on the button when a sale ends while the step is open', () => {
        form.current = {
            eventPlans: [
                eventPlan('A', ['posts'], {
                    maxMembers: 100,
                    campaignDiscountPercent: 50,
                    campaignDiscountStartsAt: '2026-12-01T00:00:00Z',
                    campaignDiscountEndsAt: '2026-12-30T10:01:00Z',
                }),
            ],
            modules: [],
            media: {},
        };
        const { result } = renderHook(() => useCreateEventPlanGroups());
        const price = () => result.current.priceLabel(result.current.groups[0]);
        expect(price()).toBe('49.50€');

        const before = result.current;
        act(() => vi.advanceTimersByTime(61_000));
        expect(result.current).not.toBe(before);
        expect(price()).toBe('99€');
    });
});
