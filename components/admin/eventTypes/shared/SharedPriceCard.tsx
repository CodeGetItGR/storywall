'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';

import type { SharedPriceBlock } from '@/lib/sharedPriceForm';

// One of the numbers every event type shares, read-only, with its own way in.
export function SharedPriceCard({
    block,
    children,
    onEditAction,
}: {
    block: SharedPriceBlock;
    children: ReactNode;
    onEditAction: (block: SharedPriceBlock) => void;
}) {
    const t = useTranslations('AdminPage.eventTypesPage.shared');
    const id = useId();

    function handleEdit() {
        onEditAction(block);
    }

    return (
        <div className="rounded-xl bg-card px-4.5 py-4">
            <div className="flex items-center justify-between gap-3">
                <h3 id={`${id}title`} className="font-bold text-ink">
                    {t(`blocks.${block}`)}
                </h3>
                <button
                    id={`${id}edit`}
                    type="button"
                    aria-labelledby={`${id}edit ${id}title`}
                    onClick={handleEdit}
                    className="-my-1 min-h-10 pl-3 text-sm font-semibold text-primary-dark hover:underline"
                >
                    {t('edit')}
                </button>
            </div>
            <p className="mb-2 text-[13px] text-ink-muted">{t(`hints.${block}`)}</p>
            {children}
        </div>
    );
}
