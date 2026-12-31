'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { EventTypePrices, SizedPrice } from '@/lib/eventTypePrices';
import { cn } from '@/lib/utils';

export function EventTypePriceCells({ prices, currency }: { prices: EventTypePrices; currency: string }) {
    const t = useTranslations('AdminPage');
    const text = usePriceTableText(currency);
    const { invitation, qr, storageBytes, wishbook, feed, all } = prices;
    const sized = (price: SizedPrice | null) => {
        const amount = text.money(price?.amountMinor ?? null);
        return price?.isFrom ? t('plans.columns.fromPrice', { price: amount }) : amount;
    };
    const guests = feed?.fewest && feed.most ? (feed.isFrom ? `${feed.fewest}–${feed.most}` : text.count(feed.most)) : null;

    return (
        <>
            <PriceCell>{text.money(invitation)}</PriceCell>
            <PriceCell note={qr === null ? null : text.storage(storageBytes)}>{text.money(qr)}</PriceCell>
            <PriceCell className="text-ink-faint">{text.money(wishbook)}</PriceCell>
            <PriceCell note={guests && t('eventTypesPage.guests', { count: guests })}>{sized(feed)}</PriceCell>
            <PriceCell note={all?.savesMinor ? t('eventTypesPage.saves', { amount: text.money(all.savesMinor) }) : null}>{sized(all)}</PriceCell>
        </>
    );
}

function PriceCell({ children, note, className }: { children: ReactNode; note?: string | null; className?: string }) {
    return (
        <td className="text-right">
            <span className={cn('font-mono text-sm whitespace-nowrap tabular-nums', className)}>{children}</span>
            {note && <span className="block text-xs whitespace-nowrap text-ink-faint">{note}</span>}
        </td>
    );
}
