'use client';

import { useCreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

// What the plan step says when it publishes a design that no plan on sale fits.
export function PlanTrialNoPlans() {
    return useCreateEventTrialContext()?.texts.noPlans;
}
