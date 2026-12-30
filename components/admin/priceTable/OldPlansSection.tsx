'use client';

import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type MouseEvent, useCallback, useId, useState } from 'react';

import { OldPlansTable } from '@/components/admin/priceTable/OldPlansTable';
import { QuietButton } from '@/components/admin/priceTable/PriceTableButtons';
import type { PriceTableResponseDto } from '@/lib/api/types';
import { cn } from '@/lib/utils';

// Closed until asked for: a type with a table sells none of these.
export function OldPlansSection({
    table,
    onRestoreAction,
    onEditClickAction,
    onDuplicateClickAction,
}: {
    table: PriceTableResponseDto;
    onRestoreAction: () => void;
    onEditClickAction: (event: MouseEvent<HTMLButtonElement>) => void;
    onDuplicateClickAction: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
    const t = useTranslations('AdminPage.plans.priceTable');
    const listId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const toggle = useCallback(() => setIsOpen((current) => !current), []);

    if (table.oldPlans.length === 0 && !table.canRestore) return null;

    return (
        <section className="rounded-xl border border-border bg-card">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2">
                <h3>
                    <button
                        type="button"
                        onClick={toggle}
                        aria-expanded={isOpen}
                        aria-controls={listId}
                        className="inline-flex min-h-10 items-center gap-2 rounded-md px-2 text-sm font-semibold text-ink"
                    >
                        <ChevronRight className={cn('h-4 w-4 text-ink-muted transition-transform', isOpen && 'rotate-90')} aria-hidden="true" />
                        {t('oldPlans')}
                        <span className="font-mono text-xs text-ink-muted">({table.oldPlans.length})</span>
                    </button>
                </h3>
                {table.canRestore && <QuietButton onClick={onRestoreAction}>{t('restore')}</QuietButton>}
            </div>

            {/* Plans */}
            <div id={listId} hidden={!isOpen} className="border-t border-border">
                <OldPlansTable table={table} onEditClickAction={onEditClickAction} onDuplicateClickAction={onDuplicateClickAction} />
            </div>
        </section>
    );
}
