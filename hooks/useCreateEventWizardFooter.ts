'use client';

import { useLocale, useTranslations } from 'next-intl';

import { useCampaignPriceClock } from '@/hooks/useCampaignPriceClock';
import type { EventTypeConvention } from '@/lib/api/types';
import { formatMoney } from '@/lib/billing';
import { dueAtActivation } from '@/lib/createEventWizardReview';
import { INCIDENT_MODE } from '@/lib/incident';
import { getOptionPriceDetails } from '@/lib/planTiers';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

// Copy rows 17-21: the type step's button names the type; any other type gets "your event".
const TYPE_CONTINUE_KEY: Partial<Record<EventTypeConvention, string>> = {
    WEDDING: 'wedding',
    BAPTISM: 'baptism',
    GENDER_REVEAL: 'reveal',
    REUNION: 'reunion',
};

export type WizardFooterAction = {
    label: string;
    disabled: boolean;
    pending: boolean;
    lock: boolean;
    // The review's error, consent hint and incident note go above the button.
    showReviewNotes: boolean;
    // Only what went wrong, on another step.
    showError?: boolean;
    // The review's other way out: design the invitation before paying.
    designFirst?: { label: string; disabled: boolean; onClick: () => void };
} & ({ submitsForm: string; onClick?: never } | { submitsForm?: never; onClick: () => void });

// The wizard's one full-width button, on every step.
export function useCreateEventWizardFooter(): WizardFooterAction | null {
    const t = useTranslations('CreateEventPage.wizard');
    const tCommon = useTranslations('Common');
    const locale = useLocale();
    const form = useCreateEventForm();
    // The pay label is worked out as it renders; this redraws it when a campaign starts or ends.
    useCampaignPriceClock(form.eventPlans);

    const base = { pending: false, lock: false, showReviewNotes: false };

    if (form.step === 'type') {
        const key = TYPE_CONTINUE_KEY[form.selectedEventType] ?? 'other';
        return { ...base, label: t(`type.continue.${key}`), disabled: !form.canContinueType, onClick: form.goToPlan };
    }
    if (form.step === 'plan') {
        return { ...base, label: t('plan.continue'), disabled: !form.canContinuePlan, onClick: form.trial ? form.goToNextStep : form.goToDetails };
    }
    if (form.step === 'details') {
        // Never disabled: tapping it shows which field is still missing.
        const saving = form.trial?.isSavingDetails ?? false;
        return { ...base, label: t('plan.continue'), disabled: saving, pending: saving, showError: Boolean(form.trial), submitsForm: form.formId };
    }
    if (form.step === 'theme') {
        return { ...base, label: t('plan.continue'), disabled: false, onClick: form.goToNextStep };
    }
    // The account screens carry their own buttons (Google, the forms, Confirm).
    if (form.step === 'account') return null;

    // A run resumed on the review knows its plan, and so its price, only once the plans load (KAN-205):
    // never "Pay 0.00" meanwhile.
    if (!form.selectedPlan || !form.selectedOption) {
        return { label: tCommon('loading'), disabled: true, pending: true, lock: false, showReviewNotes: true, submitsForm: form.formId };
    }
    const activation = getOptionPriceDetails(form.selectedPlan, form.selectedOption);
    const due = dueAtActivation(activation, form.checkoutCodePreview, form.selectedPlan.priceCurrency ?? null);
    return {
        label: t('review.pay', { amount: formatMoney(locale, due.amountMinor, due.currency) }),
        disabled: INCIDENT_MODE || form.isSubmitPending || !form.isEmailVerified || !form.consentSatisfied,
        pending: form.isSubmitPending,
        lock: true,
        showReviewNotes: true,
        designFirst: form.canDesignFirst
            ? { label: t('review.designFirst'), disabled: INCIDENT_MODE || form.isSubmitPending, onClick: () => void form.designFirst() }
            : undefined,
        submitsForm: form.formId,
    };
}
