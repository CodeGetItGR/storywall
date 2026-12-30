import type { EventBillingResponseDto, EventUsageResponseDto, PlanTierResponseDto } from '@/lib/api/types';

// The plan an event is on. Billing sends it whatever became of the plan; the public list leaves out a hidden or
// archived one. The list is the fallback for a backend that doesn't send it yet.
export function eventOwnPlan(
    plans: PlanTierResponseDto[],
    billing: Pick<EventBillingResponseDto, 'plan' | 'planTierCode'> | null | undefined,
): PlanTierResponseDto | null {
    return billing?.plan ?? plans.find((plan) => plan.scope === 'EVENT' && plan.code === billing?.planTierCode) ?? null;
}

// The name of an event's plan on screens without billing. The public list has no hidden or archived plan; usage names it
// all the same, or sends only its code (an older backend). Empty while neither is known.
export function eventPlanName(
    plan: PlanTierResponseDto | null | undefined,
    usage: Pick<EventUsageResponseDto, 'planTier' | 'planTierName'> | null | undefined,
    nameOf: (plan: PlanTierResponseDto) => string,
): string {
    return plan ? nameOf(plan) : (usage?.planTierName ?? usage?.planTier ?? '');
}
