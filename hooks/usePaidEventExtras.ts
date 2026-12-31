import { useMemo } from 'react';

import { useAppConfig } from '@/hooks/useAppConfig';
import { useEventBilling, useUpgradeOptions } from '@/hooks/useBilling';
import { useIsPrimaryHost } from '@/hooks/useIsPrimaryHost';
import type { PricedExtrasSource } from '@/hooks/usePricedExtras';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { featureAddonMode, featureAddonOffers } from '@/lib/featureAddons';
import { extraModuleKey, upgradeExtras } from '@/lib/invitationExtras';
import { eventOwnPlan } from '@/lib/ownPlan';
import { parseSiteProduct } from '@/lib/site/products';

// The extras a host can still add to a paid event, each at what it costs them now. null: none. Only its first host pays, and
// an unpaid event's plan can't change. A plan made by hand keeps its own add-ons, sold as they always were. enabled: they are about to be shown, so prices are asked for only then.
export function usePaidEventExtras(event: Pick<EventDetailResponseDto, 'id' | 'modules' | 'status'>, enabled: boolean): PricedExtrasSource | null {
    const isOffered = useIsPrimaryHost() && event.status === 'ACTIVE' && enabled;
    const appConfig = useAppConfig();
    const billing = useEventBilling(event.id, isOffered);
    const options = useUpgradeOptions(event.id, isOffered);

    return useMemo(() => {
        const plans = appConfig.data?.planTiers ?? [];
        const plan = isOffered ? eventOwnPlan(plans, billing.data) : null;
        if (!plan || !parseSiteProduct(plan.product) || !options.data) return null;
        const addons = featureAddonOffers({
            paidServices: appConfig.data?.paidServices ?? [],
            platformModules: appConfig.data?.modules ?? [],
            plan,
            eventModules: event.modules ?? [],
            ownedAddons: billing.data?.addons ?? [],
            mode: featureAddonMode(billing.data?.eventStatus),
        }).map(({ service }) => service);
        // One bought by itself before isn't sold again.
        const offers = upgradeExtras(plan.moduleKeys, options.data, plans, addons).filter(({ id }) => !isModuleAvailable(event.modules, extraModuleKey(id)));
        return offers.length > 0 ? { kind: 'paid', eventId: event.id, offers } : null;
    }, [appConfig.data, billing.data, event.id, event.modules, isOffered, options.data]);
}
