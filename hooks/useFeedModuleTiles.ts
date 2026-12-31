'use client';

import { useMemo } from 'react';

import { useAppConfig } from '@/hooks/useAppConfig';
import { useEventBilling } from '@/hooks/useBilling';
import type { PricedExtraView } from '@/hooks/usePricedExtras';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { featureAddonMode, featureAddonOffers } from '@/lib/featureAddons';
import { premiumTiles } from '@/lib/feedModuleTiles';
import { type InvitationDocument, MAX_SECTIONS } from '@/lib/invitation/document';
import { extraModuleKey } from '@/lib/invitationExtras';
import { eventOwnPlan } from '@/lib/ownPlan';

const NO_MODULES: EventDetailResponseDto['modules'] = [];
const NO_EXTRAS: readonly PricedExtraView[] = [];

// The Premium tiles for this event: its modules, and what its plan sells as add-ons (set per plan in the admin Paid
// services console). Billing is closed to co-hosts (403), so they see only the tiles that add (Open question 11).
// enabled: the sheet is open, so billing is read only then. extras: those offered with a price, which aren't offered twice.
// QR photos has no section of its own: once it is picked, its gallery is one more tile.
export function useFeedModuleTiles(
    document: InvitationDocument,
    event: Pick<EventDetailResponseDto, 'id' | 'modules'>,
    enabled: boolean,
    extras = NO_EXTRAS,
) {
    const appConfig = useAppConfig();
    const billing = useEventBilling(event.id, enabled);
    const modules = event.modules ?? NO_MODULES;

    return useMemo(() => {
        const plan = eventOwnPlan(appConfig.data?.planTiers ?? [], billing.data);
        const offers = billing.data
            ? featureAddonOffers({
                  paidServices: appConfig.data?.paidServices ?? [],
                  platformModules: appConfig.data?.modules ?? [],
                  plan,
                  eventModules: modules,
                  ownedAddons: billing.data.addons ?? [],
                  mode: featureAddonMode(billing.data.eventStatus),
              })
            : [];
        const priced = extras.filter(({ id, checked }) => id !== 'qr' || !checked).map(({ id }) => extraModuleKey(id));
        return premiumTiles({ document, modules, offers, canAdd: document.sections.length < MAX_SECTIONS, priced });
    }, [appConfig.data, billing.data, document, extras, modules]);
}
