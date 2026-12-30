'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { usePlatformModuleLabel } from '@/hooks/usePlatformModuleLabel';
import type { PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import { type NoticePlan, type PlanNoticeContext, planNoticeLines, saveNoticeLines } from '@/lib/planNotices';

// A plan's notices as sentences, measured against the other plans. `modules` are the ones the event type offers: a notice
// speaks of no other.
export function usePlanNoticeLines(plans: PlanTierResponseDto[], modules: PlatformModuleResponseDto[]) {
    const t = useTranslations('AdminPage.plans');
    const moduleLabel = usePlatformModuleLabel();

    return useMemo(() => {
        const ctx: PlanNoticeContext = {
            t,
            moduleName: (moduleKey) => moduleLabel(moduleKey).name,
            plans,
            enabledModuleKeys: modules.filter((module) => module.isEnabled).map((module) => module.moduleKey),
        };
        return {
            noticeLines: (plan: NoticePlan) => planNoticeLines(plan, ctx),
            saveNoticeLines: (before: PlanTierResponseDto, after: PlanTierResponseDto) => saveNoticeLines(before, after, ctx),
        };
    }, [moduleLabel, modules, plans, t]);
}
