'use client';

import { CopyPlus, Pencil } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';

import { AdminOrderArrows } from '@/components/admin/AdminOrderArrows';
import { AdminSortableRow } from '@/components/admin/AdminSortableRow';
import { PlanSharedGroupChip } from '@/components/admin/plans/PlanSharedGroupChip';
import { type Visibility, visibilityOf } from '@/lib/adminVisibility';
import type { PlanTierResponseDto, PlatformEventTypeResponseDto } from '@/lib/api/types';
import { formatLimitValue, formatPlanMoney, liveInitialOptions } from '@/lib/planTiers';
import type { MoveDirection } from '@/lib/sortOrder';
import { cn } from '@/lib/utils';

const STATUS_DOT: Record<Visibility, string> = { LIVE: 'bg-status-good', HIDDEN: 'bg-status-warn', ARCHIVED: 'bg-status-neutral' };
const STATUS_PILL: Record<Visibility, string> = {
    LIVE: 'bg-status-good-wash text-status-good',
    HIDDEN: 'bg-status-warn-wash text-status-warn',
    ARCHIVED: 'bg-status-neutral-wash text-status-neutral',
};

const ICON_BUTTON = 'inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-canvas hover:text-ink';

export function PlanRow({
    plan,
    allPlans,
    eventTypes,
    onEditClickAction,
    onDuplicateClickAction,
    onSelectEventTypeAction,
    isFirst,
    isLast,
    canReorder,
    onMoveAction,
}: {
    plan: PlanTierResponseDto;
    allPlans: PlanTierResponseDto[];
    eventTypes: PlatformEventTypeResponseDto[];
    onEditClickAction: (event: MouseEvent<HTMLButtonElement>) => void;
    onDuplicateClickAction: (event: MouseEvent<HTMLButtonElement>) => void;
    onSelectEventTypeAction: (key: string) => void;
    isFirst: boolean;
    isLast: boolean;
    canReorder: boolean;
    onMoveAction: (planId: string, direction: MoveDirection) => void;
}) {
    const t = useTranslations('AdminPage');
    const locale = useLocale();
    const status = visibilityOf(plan);
    // An event plan without Posts takes no guests, so its member limit says nothing.
    const takesGuests = plan.scope !== 'EVENT' || plan.moduleKeys.includes('posts');
    const price = formatPlanMoney(plan, locale);
    const liveMonths = liveInitialOptions(plan)
        .map((option) => option.months)
        .sort((left, right) => left - right);

    return (
        <AdminSortableRow id={plan.id} name={plan.name} className="border-b border-border last:border-b-0 hover:bg-canvas/60">
            <td className="max-w-64 px-3 py-2">
                <div className="flex items-center gap-2">
                    <p className="truncate font-semibold text-ink">{plan.name}</p>
                    {plan.isDefault && (
                        <span className="shrink-0 rounded-full bg-primary-light px-1.5 py-0.5 text-[9.5px] font-bold text-primary-dark">
                            {t('plans.default')}
                        </span>
                    )}
                </div>
            </td>
            <td className="px-2.5 py-2 font-mono text-ink">
                {price === null ? t('plans.noPrice') : liveMonths.length > 1 ? t('plans.columns.fromPrice', { price }) : price}
            </td>
            <td className="px-2.5 py-2 font-mono text-ink-muted">{formatLimitValue(plan.storageBytes, 'bytes') ?? t('unlimited')}</td>
            <td className="px-2.5 py-2 font-mono text-ink-muted">
                {takesGuests ? (
                    (formatLimitValue(plan.maxMembers, 'count') ?? t('unlimited'))
                ) : (
                    <>
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">{t('plans.grid.notIncluded')}</span>
                    </>
                )}
            </td>
            <td className="px-2.5 py-2 font-mono text-ink-muted">
                {liveMonths.length > 0 ? (
                    t('plans.columns.durationList', { months: liveMonths.join(' · ') })
                ) : (
                    <span className="font-sans font-semibold text-status-warn">{t('plans.columns.noDurations')}</span>
                )}
            </td>
            <td className="px-2.5 py-2">
                <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold', STATUS_PILL[status])}>
                    <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT[status])} />
                    {t(`plans.status.${status}`)}
                </span>
            </td>
            <td className="px-2.5 py-2">
                <PlanSharedGroupChip plan={plan} allPlans={allPlans} eventTypes={eventTypes} onSelectEventTypeAction={onSelectEventTypeAction} />
            </td>
            <td className="px-2.5 py-2">
                <AdminOrderArrows
                    id={plan.id}
                    name={plan.name}
                    isFirst={isFirst}
                    isLast={isLast}
                    disabled={!canReorder}
                    onMoveAction={onMoveAction}
                />
            </td>
            <td className="px-2.5 py-2 text-right">
                <div className="flex items-center justify-end gap-0.5">
                    <button
                        type="button"
                        data-plan-id={plan.id}
                        onClick={onDuplicateClickAction}
                        aria-label={t('plans.duplicate.action', { plan: plan.name })}
                        title={t('plans.duplicate.label')}
                        className={ICON_BUTTON}
                    >
                        <CopyPlus className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" data-plan-id={plan.id} onClick={onEditClickAction} aria-label={t('plans.edit')} className={ICON_BUTTON}>
                        <Pencil className="h-3.5 w-3.5" />
                    </button>
                </div>
            </td>
        </AdminSortableRow>
    );
}
