'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useId } from 'react';

import { ModuleSwitchRow } from '@/components/admin/eventTypes/modules/ModuleSwitchRow';
import type { ModuleRow } from '@/hooks/useModulesTab';
import type { ModuleCard as Card, ModuleChoice } from '@/lib/eventTypeModules';

// One product, and what it has on events of the type.
export function ModuleCard({
    card,
    always,
    rows,
    isLocked,
    action,
    onFlipAction,
    onVendorSettingsAction,
}: {
    card: Card;
    // The names of what it always has.
    always: string;
    rows: ModuleRow[];
    isLocked: boolean;
    action?: ReactNode;
    onFlipAction: (choice: ModuleChoice) => void;
    onVendorSettingsAction?: () => void;
}) {
    const t = useTranslations('AdminPage.eventTypesPage');
    const headingId = useId();

    return (
        <section aria-labelledby={headingId} className="min-w-0 rounded-xl bg-card px-5 py-4">
            {/* Header */}
            <header className="flex min-h-10 flex-wrap items-center justify-between gap-2">
                <h2 id={headingId} className="text-[17px] font-bold text-ink">
                    {t(`modules.cards.${card}.name`)}
                </h2>
                {action}
            </header>
            <p className="text-[13.5px] text-ink-muted">{t(`modules.cards.${card}.about`)}</p>
            <dl className="mt-1 flex gap-2 text-[13.5px]">
                <dt className="shrink-0 font-semibold text-ink">{t('facts.showsIn')}</dt>
                <dd className="text-ink-muted">{t(`modules.cards.${card}.showsIn`)}</dd>
            </dl>

            {/* Without a switch */}
            <p className="mt-3 rounded-lg bg-status-neutral-wash px-3 py-2.5 text-[13.5px] text-ink-muted">
                <b className="font-semibold text-ink">{t('modules.always')}</b> {always}
            </p>

            {/* With one */}
            <ul className="mt-1 divide-y divide-border/70">
                {rows.map((row) => (
                    <ModuleSwitchRow
                        key={`${row.choice.list}-${row.choice.key}`}
                        row={row}
                        isLocked={isLocked}
                        onFlipAction={onFlipAction}
                        onSettingsAction={row.choice.key === 'vendors' ? onVendorSettingsAction : undefined}
                    />
                ))}
            </ul>
        </section>
    );
}
