import type { EventBillingResponseDto, PlanTierResponseDto } from '@/lib/api/types';

// The plan an event is on. Billing sends it whatever became of the plan; the public list leaves out a hidden or
// archived one. The list is the fallback for a backend that doesn't send it yet.
export function eventOwnPlan(
    plans: PlanTierResponseDto[],
    billing: Pick<EventBillingResponseDto, 'plan' | 'planTierCode'> | null | undefined,
): PlanTierResponseDto | null {
    return billing?.plan ?? plans.find((plan) => plan.scope === 'EVENT' && plan.code === billing?.planTierCode) ?? null;
}
