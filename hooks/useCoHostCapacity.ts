import { useTranslations } from 'next-intl';

import { usePlanName } from '@/hooks/usePlanName';
import type { EventHostResponseDto, EventModuleResponseDto, PlanTierResponseDto, UpgradeOptionResponseDto } from '@/lib/api/types';
import { coHostCapacity, planModuleCount } from '@/lib/planModuleConfig';
import { firstUpgradeWith, hasMoreThan } from '@/lib/upgradeOptions';

// The event's co-host cap (its module config, else its plan), plus the notice to show once it is
// reached. Neither (archived, not public plan) means no cap here; the server's 409 still applies.
export function useCoHostCapacity(
    hosts: EventHostResponseDto[],
    currentPlan: PlanTierResponseDto | undefined,
    upgrades: { options: UpgradeOptionResponseDto[]; plans: PlanTierResponseDto[] },
    modules: EventModuleResponseDto[] | undefined,
) {
    const t = useTranslations('ManagePage.invitations.coHosts');
    const planName = usePlanName();
    const capacity = coHostCapacity(hosts, currentPlan, modules);

    let fullNotice: string | null = null;
    if (capacity.isFull && capacity.limit !== null) {
        const reached = capacity.limit;
        const maxCoHosts = (plan: PlanTierResponseDto) => planModuleCount(plan, 'co_hosts', 'maxCoHosts');
        const next = firstUpgradeWith(
            upgrades.options,
            upgrades.plans,
            (plan) => plan.moduleKeys.includes('co_hosts') && hasMoreThan(maxCoHosts(plan), reached),
        )?.plan;
        const nextLimit = next ? maxCoHosts(next) : null;
        if (!next) fullNotice = t('full');
        else if (nextLimit === null) fullNotice = t('fullWithUnlimitedUpgrade', { plan: planName(next) });
        else fullNotice = t('fullWithUpgrade', { plan: planName(next), count: nextLimit });
    }

    return {
        ...capacity,
        percent: capacity.limit ? (capacity.used / capacity.limit) * 100 : capacity.isFull ? 100 : 0,
        valueLabel: capacity.limit === null ? `${capacity.used}` : `${capacity.used} / ${capacity.limit}`,
        fullNotice,
    };
}
