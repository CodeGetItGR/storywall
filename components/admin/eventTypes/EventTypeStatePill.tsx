'use client';

import { useTranslations } from 'next-intl';

import type { EventTypeState } from '@/lib/eventTypePrices';
import { cn } from '@/lib/utils';

export function EventTypeStatePill({ state }: { state: EventTypeState }) {
    const t = useTranslations('AdminPage.eventTypesPage.states');

    return (
        <span
            className={cn(
                'inline-block rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold whitespace-nowrap',
                state === 'ON_SALE' ? 'bg-status-good-wash text-status-good' : 'bg-status-neutral-wash text-ink-muted',
            )}
        >
            {t(state)}
        </span>
    );
}
