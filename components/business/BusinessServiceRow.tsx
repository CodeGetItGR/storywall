'use client';

import { ChevronRight, Lock } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { BusinessArt } from '@/components/business/BusinessArt';
import { SERVICE_ART } from '@/components/business/businessServiceArt';
import { formatMoney } from '@/lib/billing';
import type { BusinessServiceRow as Row, BusinessServiceValue } from '@/lib/business';
import { cn } from '@/lib/utils';
import { formatReachCount } from '@/lib/vendorReach';

const PILL = 'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold';
const QUIET_PILL = cn(PILL, 'bg-surface-muted text-ink-muted');

// One service: its drawing, title and one-line description, and one value on the right. A button when it opens
// something; a plain row otherwise (what isn't out yet, or a partner perk with nothing to open).
export function BusinessServiceRow({ row, onOpenAction }: { row: Row; onOpenAction: (row: Row) => void }) {
    const tBenefits = useTranslations('Vendors.partner.benefits');
    const tServices = useTranslations('BusinessPage.services');
    const comingSoon = 'comingSoon' in row;
    // A partner perk for a non-partner: greyed out with a lock where the arrow goes; the "For partners" heading says why.
    const locked = row.value?.kind === 'partnersOnly';
    const open = useCallback(() => onOpenAction(row), [onOpenAction, row]);
    const body = (
        <>
            {/* Drawing */}
            <span className={cn('shrink-0', locked && 'opacity-50 grayscale')}>
                <BusinessArt art={SERVICE_ART[row.key]} size="row" muted={comingSoon} />
            </span>

            {/* Title and description */}
            <span className={cn('min-w-0 flex-1', comingSoon && 'opacity-60', locked && 'opacity-55')}>
                <span className="block text-[15px] font-semibold text-ink">{tBenefits(`${row.key}.title`)}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-muted">{tBenefits(`${row.key}.body`)}</span>
            </span>

            {/* Value */}
            {comingSoon ? <span className={QUIET_PILL}>{tServices('comingSoon')}</span> : <RowValue value={row.value} />}
            {locked ? (
                <Lock className="size-4 shrink-0 text-ink-muted" aria-hidden="true" strokeWidth={2.5} />
            ) : (
                row.opens && <ChevronRight className="size-4 shrink-0 text-ink-faint" aria-hidden="true" />
            )}
        </>
    );
    const layout = 'flex min-h-19 w-full items-center gap-3.5 py-2 text-left lg:-mx-3 lg:w-[calc(100%+1.5rem)] lg:rounded-2xl lg:px-3';

    return (
        <li>
            {row.opens ? (
                <button type="button" onClick={open} className={cn(layout, 'rounded-2xl focus-ring lg:hover:bg-surface-muted/50')}>
                    {body}
                </button>
            ) : (
                <div className={layout}>{body}</div>
            )}
        </li>
    );
}

function RowValue({ value }: { value: BusinessServiceValue }) {
    const t = useTranslations('BusinessPage');
    const locale = useLocale();
    if (!value) return null;

    switch (value.kind) {
        case 'new':
            return <span className={cn(PILL, 'bg-primary text-white')}>{t('inquiries.new')}</span>;
        case 'partnersOnly':
            return null;
        case 'count':
            return <span className="shrink-0 text-[13px] font-bold text-ink tabular-nums">{formatReachCount(locale, value.count)}</span>;
        case 'views':
            return <span className="shrink-0 text-[13px] font-bold text-ink tabular-nums">{t('events.rowViews', { count: value.count })}</span>;
        case 'owed':
            return (
                <span className="shrink-0 text-[13px] font-bold text-status-good tabular-nums">{formatMoney(locale, value.minor, value.currency)}</span>
            );
    }
}
