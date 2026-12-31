import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';

import { pricedExtraIcon, usePricedExtraCopy } from '@/hooks/usePricedExtraCopy';
import type { PlanTierResponseDto } from '@/lib/api/types';
import type { InvitationDocument } from '@/lib/invitation/document';
import {
    type ExtrasTotal,
    invitationExtras,
    pickedExtras,
    type PricedExtraId,
    type PricedExtraItem,
    pricedExtraItems,
    tableExtras,
    type UpgradeExtra,
} from '@/lib/invitationExtras';
import { trialExtras } from '@/lib/invitationTrial/details';
import { trialPlans } from '@/lib/invitationTrial/plans';
import type { TrialExtra } from '@/lib/invitationTrial/types';
import { priceTablePlans } from '@/lib/productPicks';
import { routes } from '@/lib/routes';

export type PricedExtrasSource =
    // A design being tried: a tap picks one, and everything is paid at Publish. plans: every one of its event type on sale.
    | { kind: 'trial'; plans: readonly PlanTierResponseDto[]; extras: readonly TrialExtra[]; setExtras: (extras: TrialExtra[]) => void }
    // A paid event: a tap opens its payment, for the difference or for the add-on.
    | { kind: 'paid'; eventId: string; offers: readonly UpgradeExtra[] };

export type PricedExtraView = Pick<PricedExtraItem, 'id' | 'checked' | 'isLocked'> & {
    name: string;
    icon: string;
    // "49€", "+49€" where it is added to what is paid, or "Included".
    tag: string;
    // Where it is paid; null: a tap picks it.
    href: string | null;
};

// What the invitation and everything picked cost together, and what that takes off.
export type PricedExtrasTotalView = { label: string; amount: string; discount: { label: string; amount: string } | null };

type Priced = { items: (PricedExtraItem & { href: string | null })[]; total: ExtrasTotal | null };
const NONE: Priced = { items: [], total: null };

type SetBlock = (module: 'wishbook' | 'gallery', shown: boolean) => void;

// The extras that cost more, for the guide and the "Add section" sheet; empty where none is sold. document: the design as it
// is on the screen now. setBlock: adds the tool's section to it, or takes it out.
export function usePricedExtras(source: PricedExtrasSource | null, document: InvitationDocument, setBlock: SetBlock) {
    const t = useTranslations('PricedExtras');
    const copy = usePricedExtraCopy();
    const { items, total } = useMemo<Priced>(() => {
        if (!source) return NONE;
        if (source.kind === 'paid')
            return {
                items: source.offers.map((offer) => ({
                    id: offer.id,
                    amountMinor: offer.amountMinor,
                    currency: offer.currency,
                    checked: false,
                    isLocked: false,
                    href:
                        'addonCode' in offer
                            ? routes.events.settingsAddons(source.eventId, { add: offer.addonCode })
                            : routes.events.checkoutReview(source.eventId, 'upgrade', { code: offer.planCode, option: offer.optionId }),
                })),
                total: null,
            };
        const picked = pickedExtras(document, source.extras);
        const sold = priceTablePlans(source.plans);
        const view = sold ? tableExtras(sold, picked) : invitationExtras(trialPlans(source.plans), picked);
        if (!view) return NONE;
        return {
            items: pricedExtraItems(view, document).map((item) => ({ ...item, href: null })),
            total: 'total' in view ? view.total : null,
        };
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
            items.map(({ id, amountMinor, currency, from, checked, isLocked, href }) => ({
                id,
                checked,
                isLocked,
                href,
                name: copy.name(id),
                icon: pricedExtraIcon(id),
                // From a price table each has its own price. Elsewhere it is what it adds.
                tag: amountMinor !== null && from !== undefined ? copy.price(amountMinor, currency, from) : copy.tag(amountMinor, currency),
            })),
        [copy, items],
    );
    const totalView = useMemo<PricedExtrasTotalView | null>(
        () =>
            total && {
                label: t('total'),
                amount: copy.price(total.totalMinor, total.currency, total.from),
                discount: total.discountMinor > 0 ? { label: t('discount'), amount: copy.discount(total.discountMinor, total.currency) } : null,
            },
        [copy, t, total],
    );
    return { heading: copy.heading, items: views, total: totalView, onPick };
}
