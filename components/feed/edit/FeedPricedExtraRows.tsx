'use client';

import Image from 'next/image';
import { useCallback } from 'react';

import { SetupTick } from '@/components/feed/setup/SetupTick';
import { AppLink } from '@/components/ui/AppLink';
import type { PricedExtraView } from '@/hooks/usePricedExtras';
import type { PricedExtraId } from '@/lib/invitationExtras';
import { cn } from '@/lib/utils';

const ROW =
    'flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-[15px] text-ink hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';

type FeedPricedExtraRowsProps = { items: readonly PricedExtraView[]; onPick: (id: PricedExtraId) => void };

// The extras that cost more, in the Add section sheet: a row each, with its price. A tap picks it, or opens its payment on a
// paid event.
export function FeedPricedExtraRows({ items, onPick }: FeedPricedExtraRowsProps) {
    return (
        <ul className="flex flex-col">
            {items.map((item) => (
                <li key={item.id}>
                    <PricedExtraRow item={item} onPick={onPick} />
                </li>
            ))}
        </ul>
    );
}

type PricedExtraRowProps = { item: PricedExtraView; onPick: (id: PricedExtraId) => void };

// The label is the name and the price, so the icon's alt isn't read twice. A locked row takes no tap, and is still read.
function PricedExtraRow({ item, onPick }: PricedExtraRowProps) {
    const { id, name, icon, tag, checked, isLocked, href } = item;
    const pick = useCallback(() => {
        if (!isLocked) onPick(id);
    }, [id, isLocked, onPick]);
    const label = `${name}, ${tag}`;
    const content = (
        <>
            <Image src={icon} alt={name} width={26} height={26} className="h-6.5 w-6.5 shrink-0" unoptimized />
            <span aria-hidden="true" className="min-w-0 flex-1 wrap-anywhere hyphens-auto">
                {name}
            </span>
            <span aria-hidden="true" className="shrink-0 text-[13px] font-semibold whitespace-nowrap text-ink-muted">
                {tag}
            </span>
        </>
    );

    return href ? (
        <AppLink href={href} aria-label={label} className={ROW}>
            {content}
        </AppLink>
    ) : (
        <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-disabled={isLocked || undefined}
            aria-label={label}
            onClick={pick}
            className={cn(ROW, isLocked && 'cursor-default hover:bg-transparent')}
        >
            {content}
            <SetupTick checked={checked} />
        </button>
    );
}
