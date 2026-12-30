import { localInputToInstant, priceInputToMinor } from '@/lib/adminPlanForm';
import type { PlanLimitValues } from '@/lib/adminPlanLimits';
import { emptyToNull, numberOrNull } from '@/lib/adminUtils';
import { visibilityFlags } from '@/lib/adminVisibility';
import type { BillingPeriod, EventTypeConvention, PlanScope, PlanTierRequestDto } from '@/lib/api/types';

// The new plan form's controls that live in state rather than in FormData.
export type PlanCreateControls = {
    eventTypeKey: EventTypeConvention | null;
    sortOrder: number;
    isGiftable: boolean;
    limits: PlanLimitValues;
};

// The plan as it is first saved: hidden and not the default, so nothing is on sale before its lengths and modules are in.
export function planCreateRequest(
    formData: FormData,
    scope: PlanScope,
    { eventTypeKey, sortOrder, isGiftable, limits }: PlanCreateControls,
): PlanTierRequestDto {
    return {
        code: String(formData.get('code') ?? '')
            .trim()
            .toUpperCase(),
        scope,
        name: String(formData.get('name') ?? '').trim(),
        description: emptyToNull(formData.get('description')),
        sortOrder,
        isDefault: false,
        ...visibilityFlags('HIDDEN'),
        // An EVENT plan is priced by its durations, saved right after it.
        ...(scope === 'EVENT'
            ? { ...limits, isGiftable, eventTypeKey: eventTypeKey ?? undefined }
            : { priceAmountMinor: priceInputToMinor(formData.get('price')) }),
        priceCurrency: emptyToNull(formData.get('priceCurrency'))?.toUpperCase() ?? null,
        billingPeriod: (emptyToNull(formData.get('billingPeriod')) as BillingPeriod | null) ?? null,
        discountPercent: numberOrNull(formData.get('discountPercent')),
        discountLabel: emptyToNull(formData.get('discountLabel')),
        discountStartsAt: localInputToInstant(formData.get('discountStartsAt')),
        discountEndsAt: localInputToInstant(formData.get('discountEndsAt')),
    };
}
