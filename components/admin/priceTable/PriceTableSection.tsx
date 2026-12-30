'use client';

import { useTranslations } from 'next-intl';
import { type MouseEvent, useCallback } from 'react';

import { OldPlansOnlyBanners } from '@/components/admin/priceTable/OldPlansOnlyBanners';
import { OldPlansSection } from '@/components/admin/priceTable/OldPlansSection';
import { PriceTable } from '@/components/admin/priceTable/PriceTable';
import { PriceTableCopyDrawer } from '@/components/admin/priceTable/PriceTableCopyDrawer';
import { PriceTableDrawer } from '@/components/admin/priceTable/PriceTableDrawer';
import { PriceTableRestoreModal } from '@/components/admin/priceTable/PriceTableRestoreModal';
import { useLocalizedText } from '@/hooks/useLocalizedText';
import type { PriceTablePaneState } from '@/hooks/usePriceTablePane';
import type { PlanTierResponseDto, PlatformEventTypeResponseDto, PriceTableResponseDto } from '@/lib/api/types';

// An event type's price table with its banners, old plans and drawers.
export function PriceTableSection({
    pane,
    table,
    eventTypes,
    allPlans,
    onOpenPlanAction,
    onDuplicateClickAction,
    onSavedAction,
}: {
    pane: PriceTablePaneState;
    table: PriceTableResponseDto;
    eventTypes: PlatformEventTypeResponseDto[];
    allPlans: PlanTierResponseDto[];
    onOpenPlanAction: (planId: string) => void;
    onDuplicateClickAction: (event: MouseEvent<HTMLButtonElement>) => void;
    onSavedAction: (message: string) => void;
}) {
    const t = useTranslations('AdminPage.plans.priceTable');
    const localizedText = useLocalizedText();
    const { drawer, closeDrawer } = pane;
    const typeName = useCallback(
        (key: string) => localizedText(eventTypes.find((type) => type.eventTypeKey === key)?.name, key),
        [eventTypes, localizedText],
    );

    const handleSaved = useCallback(() => {
        closeDrawer();
        onSavedAction(t('saved'));
    }, [closeDrawer, onSavedAction, t]);

    function handleOpenRow(event: MouseEvent<HTMLButtonElement>) {
        const plan = allPlans.find((candidate) => candidate.code === event.currentTarget.dataset.planCode);
        if (plan) onOpenPlanAction(plan.id);
    }
    function handleOpenOldPlan(event: MouseEvent<HTMLButtonElement>) {
        onOpenPlanAction(event.currentTarget.dataset.planId!);
    }

    return (
        <>
            {/* Codes and add-ons left on old plans */}
            <OldPlansOnlyBanners table={table} eventPlans={allPlans} />

            {/* Prices */}
            <PriceTable table={table} onOpenPlanAction={handleOpenRow} />

            {/* Old plans */}
            {table.status === 'ON_SALE' && (
                <OldPlansSection
                    table={table}
                    onRestoreAction={pane.openRestore}
                    onEditClickAction={handleOpenOldPlan}
                    onDuplicateClickAction={onDuplicateClickAction}
                />
            )}

            {/* Edit prices */}
            {drawer?.kind === 'edit' && (
                <PriceTableDrawer
                    key={drawer.id}
                    open={pane.isDrawerOpen}
                    table={drawer.table}
                    eventTypeName={typeName(drawer.table.eventType)}
                    onCloseAction={closeDrawer}
                    onClosedAction={pane.dropDrawer}
                    onSavedAction={handleSaved}
                />
            )}

            {/* Copy to other event types */}
            {drawer?.kind === 'copy' && (
                <PriceTableCopyDrawer
                    key={drawer.id}
                    open={pane.isDrawerOpen}
                    table={drawer.table}
                    eventTypes={eventTypes}
                    onCloseAction={closeDrawer}
                    onClosedAction={pane.dropDrawer}
                    onSavedAction={handleSaved}
                />
            )}

            {/* Restore old plans */}
            <PriceTableRestoreModal open={pane.isRestoreOpen} table={table} onCloseAction={pane.closeRestore} />
        </>
    );
}
