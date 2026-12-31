'use client';

import { useLocale } from 'next-intl';

import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { Locale } from '@/i18n/config';
import { joinFeatureNames } from '@/lib/createEventPlanChoice';
import { formatLandingAmount } from '@/lib/landingPricing';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';
import { useCreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

// What the plan step adds when it publishes a design.

// What the invitation shows and this plan doesn't have.
export function PlanTrialMissing({ missing }: { missing: string[] }) {
    const texts = useCreateEventTrialContext()?.texts;
    const { selectedEventType } = useCreateEventForm();
    const moduleCopy = useModuleCopy(selectedEventType);
    const list = joinFeatureNames(missing.map((key) => moduleCopy(key).name));

    return (
        <p role="status" className="rounded-2xl bg-[#fbf1e6] px-4 py-3 text-sm text-ink">
            {texts?.notInPlan(list, missing.length)}
        </p>
    );
}

export function PlanTrialSaving({ saving }: { saving: { amountMinor: number; currency: string } }) {
    const locale = useLocale() as Locale;
    const texts = useCreateEventTrialContext()?.texts;
    return <span className="text-sm font-bold text-ink">{texts?.saving(formatLandingAmount(saving.amountMinor, saving.currency, locale))}</span>;
}

export function PlanTrialNoPlans() {
    return useCreateEventTrialContext()?.texts.noPlans;
}
