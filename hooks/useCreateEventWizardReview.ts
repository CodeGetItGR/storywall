'use client';

import { useLocale, useTranslations } from 'next-intl';

import { useLocalizedAppEventTypeCopy } from '@/hooks/useLocalizedAppEventTypeCopy';
import { usePlanShortName } from '@/hooks/usePlanName';
import { createEventTypePhoto } from '@/lib/createEventCatalog';
import { joinLine, planRowDetail } from '@/lib/createEventWizardReview';
import { formatEventDateParts } from '@/lib/datetime';
import { liveInitialOptions } from '@/lib/planTiers';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

// The review's summary card: the event (Edit → details) and the plan (Change → plan).
export function useCreateEventWizardReview() {
    const locale = useLocale();
    const tDurations = useTranslations('Durations');
    const tPricing = useTranslations('LandingPage.pricing');
    const form = useCreateEventForm();
    const typeCopy = useLocalizedAppEventTypeCopy();
    const planName = usePlanShortName();

    const type = form.eventTypes.find((entry) => entry.eventTypeKey === form.selectedEventType);
    const plan = form.selectedPlan;
    const option = form.selectedOption;
    // The plan of an event that exists stays; with one duration there is nothing left to change.
    const canChangePlan = !form.trial?.isLocked || (plan && liveInitialOptions(plan).length > 1);

    return {
        event: {
            photoSrc: createEventTypePhoto(form.selectedEventType, type?.imageUrl ?? null),
            alt: typeCopy(form.selectedEventType).name,
            title: form.trimmedTitle,
            // What the plan doesn't ask for isn't saved, even when it was typed for another plan.
            line: joinLine([
                form.asksDate ? formatEventDateParts(locale, form.startAt, null)?.date : null,
                form.asksVenue ? form.locationName : null,
            ]),
            onEdit: form.goToDetails,
        },
        plan:
            plan && option
                ? {
                      // The guests are on the line below.
                      title: joinLine([planName(plan), tDurations('months', { count: option.months })]),
                      detail: planRowDetail(plan, {
                          guestsUpTo: (count) => tPricing('guestsUpTo', { count }),
                          guestsUnlimited: tPricing('guestsUnlimited'),
                          storageUnlimited: tPricing('storageUnlimited'),
                      }),
                      onChange: canChangePlan ? form.goToPlan : null,
                  }
                : null,
        // A resumed run on the review: the plan row waits for the plans (KAN-205).
        planLoading: !(plan && option) && form.isPlansLoading,
    };
}

export type CreateEventWizardReview = ReturnType<typeof useCreateEventWizardReview>;
