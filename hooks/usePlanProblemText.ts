'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { usePlatformModuleLabel } from '@/hooks/usePlatformModuleLabel';
import type { PlanProblemDto } from '@/lib/api/types';
import { formatMoney } from '@/lib/billing';
import { type PlanProblemContext, planProblemLines, planRefusalLines } from '@/lib/planProblems';

// A plan's problems, and why a request about it was refused, as sentences.
export function usePlanProblemText() {
    const t = useTranslations('AdminPage.plans');
    const locale = useLocale();
    const moduleLabel = usePlatformModuleLabel();

    return useMemo(() => {
        const ctx: PlanProblemContext = {
            t,
            moduleName: (moduleKey) => moduleLabel(moduleKey).name,
            money: (amountMinor, currency) => formatMoney(locale, amountMinor, currency),
        };
        return {
            problemLines: (problems: PlanProblemDto[]) => planProblemLines(problems, ctx),
            refusalLines: (error: unknown) => planRefusalLines(error, ctx),
        };
    }, [locale, moduleLabel, t]);
}
