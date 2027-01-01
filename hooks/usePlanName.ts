import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import type { PlanTierResponseDto } from '@/lib/api/types';
import { planDisplayName, type PlanNameCopy, planNameCopy, planNameList, planShortName } from '@/lib/planNames';

// The messages plan names are built from.
export function usePlanNameCopy(): PlanNameCopy {
    const t = useTranslations('PlanNames');
    return useMemo(() => planNameCopy(t), [t]);
}

type NamedPlan = Pick<PlanTierResponseDto, 'name' | 'maxMembers' | 'product'>;

// Names a plan for the reader (lib/planNames.ts).
export function usePlanName(): (plan: NamedPlan) => string {
    const copy = usePlanNameCopy();
    return useMemo(() => (plan: NamedPlan) => planDisplayName(plan, copy), [copy]);
}

// The same without the guests, where they are shown beside it.
export function usePlanShortName(): (plan: NamedPlan) => string {
    const copy = usePlanNameCopy();
    return useMemo(() => (plan: NamedPlan) => planShortName(plan, copy), [copy]);
}

// Names several plans in one sentence.
export function usePlanNameList(): (plans: NamedPlan[]) => string {
    const copy = usePlanNameCopy();
    return useMemo(() => (plans: NamedPlan[]) => planNameList(plans, copy), [copy]);
}
