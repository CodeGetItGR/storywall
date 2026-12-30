'use client';

import { CopyPlus, Eye, Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';

import { PlanStatusBadge } from '@/components/admin/plans/PlanStatusBadge';
import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { PriceTableOldPlanDto, PriceTableResponseDto } from '@/lib/api/types';
import { cn } from '@/lib/utils';

const HEAD = 'px-2.5 py-2 text-right font-bold';
const NUMBER = 'px-2.5 py-2 text-right font-mono whitespace-nowrap text-ink-muted';
const ICON_BUTTON = 'inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-canvas hover:text-ink';

const visibilityOfOldPlan = (plan: PriceTableOldPlanDto) => (plan.onSale ? 'LIVE' : plan.assignable ? 'HIDDEN' : 'ARCHIVED');

// The plans the price table replaced. One made by hand opens in the plan editor; a former size is read-only.
export function OldPlansTable({
    table,
    onEditClickAction,
    onDuplicateClickAction,
}: {
    table: PriceTableResponseDto;
    onEditClickAction: (event: MouseEvent<HTMLButtonElement>) => void;
    onDuplicateClickAction: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
    const t = useTranslations('AdminPage');
    const tGuests = useTranslations('ManagePage.rsvpGuests');
    const text = usePriceTableText(table.currency);

    return (
        <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-[13px]">
                <thead>
                    <tr className="border-b border-border text-left text-[11px] font-bold tracking-wide text-ink-faint uppercase">
                        <th className="px-2 py-2 font-bold sm:px-3">{t('plans.columns.plan')}</th>
                        <th className={HEAD}>{tGuests('title')}</th>
                        <th className={HEAD}>{t('plans.columns.storage')}</th>
                        <th className={HEAD}>{t('plans.columns.price')}</th>
                        <th className="px-2.5 py-2 font-bold">{t('plans.columns.status')}</th>
                        <th className={HEAD}>{t('metrics.events')}</th>
                        <th className="px-2.5 py-2">
                            <span className="sr-only">{t('plans.edit')}</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {table.oldPlans.map((plan) => {
                        const name = text.lineName(plan);
                        return (
                            <tr key={plan.id} className="border-b border-border last:border-b-0">
                                <th scope="row" className="max-w-64 px-2 py-2 text-left font-normal sm:px-3">
                                    <span className="block truncate font-semibold text-ink">{name}</span>
                                    <span className="block truncate font-mono text-[11px] text-ink-muted">{plan.code}</span>
                                </th>
                                <td className={NUMBER}>{plan.guests === null ? t('unlimited') : text.count(plan.guests)}</td>
                                <td className={NUMBER}>{plan.storageBytes === null ? t('unlimited') : text.storage(plan.storageBytes)}</td>
                                <td className={cn(NUMBER, 'text-ink')}>{text.money(plan.priceAmountMinor, plan.currency)}</td>
                                <td className="px-2.5 py-2">
                                    <PlanStatusBadge status={visibilityOfOldPlan(plan)} />
                                </td>
                                <td className={NUMBER}>{text.count(plan.paidEvents)}</td>
                                <td className="px-2.5 py-1 text-right whitespace-nowrap">
                                    {!plan.product && (
                                        <button
                                            type="button"
                                            data-plan-id={plan.id}
                                            onClick={onDuplicateClickAction}
                                            aria-label={t('plans.duplicate.action', { plan: name })}
                                            title={t('plans.duplicate.label')}
                                            className={ICON_BUTTON}
                                        >
                                            <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        data-plan-id={plan.id}
                                        onClick={onEditClickAction}
                                        aria-label={`${plan.product ? t('plans.sections.details') : t('plans.edit')}: ${name}`}
                                        title={plan.product ? t('plans.sections.details') : t('plans.edit')}
                                        className={ICON_BUTTON}
                                    >
                                        {plan.product ? (
                                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                        ) : (
                                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                        )}
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
