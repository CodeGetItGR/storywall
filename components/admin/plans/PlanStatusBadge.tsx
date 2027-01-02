'use client';

import { useTranslations } from 'next-intl';

import type { Visibility } from '@/lib/adminVisibility';
import { cn } from '@/lib/utils';

const STATUS_DOT: Record<Visibility, string> = { LIVE: 'bg-status-good', HIDDEN: 'bg-status-warn', ARCHIVED: 'bg-status-neutral' };
const STATUS_PILL: Record<Visibility, string> = {
    LIVE: 'bg-status-good-wash text-status-good',
    HIDDEN: 'bg-status-warn-wash text-status-warn',
    ARCHIVED: 'bg-status-neutral-wash text-status-neutral',
};

export function PlanStatusBadge({ status }: { status: Visibility }) {
    const t = useTranslations('AdminPage.plans.status');

    return (
        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold', STATUS_PILL[status])}>
            <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT[status])} />
            {t(status)}
        </span>
    );
}
