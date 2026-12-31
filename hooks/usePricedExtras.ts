import { useCallback, useMemo } from 'react';

import { pricedExtraIcon, usePricedExtraCopy } from '@/hooks/usePricedExtraCopy';
import type { PlanTierResponseDto } from '@/lib/api/types';
import type { InvitationDocument } from '@/lib/invitation/document';
import {
    invitationExtras,
    pickedExtras,
    type PricedExtraId,
    type PricedExtraItem,
    pricedExtraItems,
    type UpgradeExtra,
} from '@/lib/invitationExtras';
import { trialExtras } from '@/lib/invitationTrial/details';
import type { TrialExtra } from '@/lib/invitationTrial/types';
import { routes } from '@/lib/routes';

export type PricedExtrasSource =
    // A design being tried: a tap picks one, and everything is paid at Publish.
    | { kind: 'trial'; plans: readonly PlanTierResponseDto[]; extras: readonly TrialExtra[]; setExtras: (extras: TrialExtra[]) => void }
    // A paid event: a tap opens its payment, for the difference or for the add-on.
    | { kind: 'paid'; eventId: string; offers: readonly UpgradeExtra[] };

export type PricedExtraView = Pick<PricedExtraItem, 'id' | 'checked' | 'isLocked'> & {
    name: string;
    icon: string;
    // "+49€", or "Included".
    tag: string;
    // Where it is paid; null: a tap picks it.
    href: string | null;
};

type SetBlock = (module: 'wishbook' | 'gallery', shown: boolean) => void;

// The extras that cost more, for the guide and the "Add section" sheet; empty where none is sold. document: the design as it
// is on the screen now. setBlock: adds the tool's section to it, or takes it out.
export function usePricedExtras(source: PricedExtrasSource | null, document: InvitationDocument, setBlock: SetBlock) {
    const copy = usePricedExtraCopy();
    const items = useMemo<(PricedExtraItem & { href: string | null })[]>(() => {
        if (!source) return [];
        if (source.kind === 'paid')
            return source.offers.map((offer) => ({
                id: offer.id,
                amountMinor: offer.amountMinor,
                currency: offer.currency,
                checked: false,
                isLocked: false,
                href:
                    'addonCode' in offer
                        ? routes.events.settingsAddons(source.eventId, { add: offer.addonCode })
                        : routes.events.checkoutReview(source.eventId, 'upgrade', { code: offer.planCode, option: offer.optionId }),
            }));
        const view = invitationExtras(source.plans, pickedExtras(document, source.extras));
        return view ? pricedExtraItems(view, document).map((item) => ({ ...item, href: null })) : [];
    }, [document, source]);

    const onPick = useCallback(
        (id: PricedExtraId) => {
            const item = items.find((entry) => entry.id === id);
            if (!item || item.isLocked || source?.kind !== 'trial') return;
            if (id === 'wishbook') {
                setBlock('wishbook', !item.checked);
                return;
            }
            source.setExtras(trialExtras(item.checked ? source.extras.filter((entry) => entry !== id) : [...source.extras, id]));
            // Guests' photos can't stay on the page without it.
            if (id === 'qr' && item.checked) setBlock('gallery', false);
        },
        [items, setBlock, source],
    );

    const views = useMemo<PricedExtraView[]>(
        () =>
            items.map(({ id, amountMinor, currency, checked, isLocked, href }) => ({
                id,
                checked,
                isLocked,
                href,
                name: copy.name(id),
                icon: pricedExtraIcon(id),
                tag: copy.tag(amountMinor, currency),
            })),
        [copy, items],
    );
    return { heading: copy.heading, items: views, onPick };
}
