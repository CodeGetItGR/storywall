'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback } from 'react';

import { useAdminNavigation } from '@/components/admin/AdminNavigationContext';
import { useLocalizedModuleLabel } from '@/hooks/useLocalizedModuleLabel';
import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import { liveInitialOptions } from '@/lib/planTiers';

// A plan made by a price table: what it gives, and the events on it. Nothing here can be changed.
export function TablePlanView({ plan, modules }: { plan: PlanTierResponseDto; modules: PlatformModuleResponseDto[] }) {
    const t = useTranslations('AdminPage');
    const tGuests = useTranslations('ManagePage.rsvpGuests');
    const { sendTo } = useAdminNavigation();
    const moduleLabel = useLocalizedModuleLabel(modules);
    const text = usePriceTableText(plan.priceCurrency ?? 'EUR');
    const paidEvents = plan.paidEventCount ?? 0;
    const showEvents = useCallback(() => sendTo('events', { planCode: plan.code }), [plan.code, sendTo]);

    return (
        <div className="space-y-6">
            <p className="rounded-lg bg-status-neutral-wash px-3 py-2 text-sm text-ink">{t('plans.priceTable.planInTable')}</p>

            {/* Details */}
            <section>
                <h4 className="mb-2 text-sm font-bold text-ink">{t('plans.sections.details')}</h4>
                <dl className="divide-y divide-border text-sm">
                    <Fact label={t('orders.columns.code')}>{plan.code}</Fact>
                    <Fact label={t('fields.price')}>{text.money(liveInitialOptions(plan)[0]?.priceAmountMinor ?? null)}</Fact>
                    <Fact label={t('plans.priceTable.columns.extension')}>
                        {text.money(plan.extensionOptions?.find((option) => option.active)?.priceAmountMinor ?? null)}
                    </Fact>
                    <Fact label={t('fields.storage')}>{text.storage(plan.storageBytes)}</Fact>
                    <Fact label={tGuests('title')}>{plan.maxMembers === null ? '—' : text.count(plan.maxMembers)}</Fact>
                    <Fact label={t('metrics.events')}>
                        <button type="button" onClick={showEvents} className="min-h-8 text-ink underline decoration-line-strong underline-offset-4">
                            {t('events.count', { count: paidEvents })}
                        </button>
                    </Fact>
                </dl>
            </section>

            {/* Modules */}
            <section>
                <h4 className="mb-2 text-sm font-bold text-ink">{t('plans.includedModules')}</h4>
                <ul className="flex flex-wrap gap-1.5">
                    {plan.moduleKeys.map((moduleKey) => (
                        <li key={moduleKey} className="rounded-md bg-canvas px-2 py-1 text-xs font-semibold text-ink">
                            {moduleLabel(moduleKey).name}
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex items-baseline justify-between gap-4 py-2">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="font-mono break-all text-ink">{children}</dd>
        </div>
    );
}
