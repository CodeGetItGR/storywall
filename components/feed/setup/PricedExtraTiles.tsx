'use client';

import { useCallback, useId } from 'react';

import { EXTRA_TILE, GROUP_TITLE, PICKED } from '@/components/feed/setup/setupStyles';
import { SetupTileFace } from '@/components/feed/setup/SetupTileFace';
import type { PricedExtrasTotalView, PricedExtraView } from '@/hooks/usePricedExtras';
import type { PricedExtraId } from '@/lib/invitationExtras';
import { cn } from '@/lib/utils';

type PricedExtraTilesProps = {
    heading: string;
    items: PricedExtraView[];
    total: PricedExtrasTotalView | null;
    onTap: (id: PricedExtraId) => void;
};

// The extras that cost more, under the free ones. Three in a row, so a long name and its price fit on a phone.
export function PricedExtraTiles({ heading, items, total, onTap }: PricedExtraTilesProps) {
    const titleId = useId();
    return (
        <section aria-labelledby={titleId} className="mt-5 lg:mt-6">
            {/* Heading */}
            <h3 id={titleId} className={GROUP_TITLE}>
                {heading}
            </h3>

            {/* Extras */}
            <div className="-mx-3 mt-2 grid grid-cols-3 gap-x-0.5 gap-y-1 lg:mx-0 lg:gap-1.5">
                {items.map((item) => (
                    <PricedExtraTile key={item.id} item={item} onTap={onTap} />
                ))}
            </div>

            {/* Discount */}
            {total?.discount && (
                <p className="mt-3 flex justify-between gap-3 border-t border-black/8 pt-3 text-[15px] text-ink">
                    <span>{total.discount.label}</span>
                    <span className="tabular-nums">{total.discount.amount}</span>
                </p>
            )}
        </section>
    );
}

function PricedExtraTile({ item, onTap }: { item: PricedExtraView; onTap: (id: PricedExtraId) => void }) {
    const { id, name, icon, tag, checked, isLocked, href } = item;
    const tap = useCallback(() => onTap(id), [id, onTap]);
    return (
        <button
            type="button"
            // One that opens the payment is never ticked here.
            {...(href === null && { role: 'checkbox', 'aria-checked': checked })}
            aria-disabled={isLocked || undefined}
            onClick={isLocked ? undefined : tap}
            className={cn(EXTRA_TILE, isLocked ? 'cursor-default' : 'hover:bg-[#f6f4f3]', PICKED)}
        >
            <SetupTileFace name={name} icon={icon} checked={checked} />
            {/* Price. The space keeps it a word of its own when the tile is read out. */}{' '}
            <span className="max-w-full font-semibold text-ink-muted">{tag}</span>
        </button>
    );
}
