'use client';

import { useTranslations } from 'next-intl';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { LoadError } from '@/components/admin/eventTypes/LoadError';
import { PlanCreateForm } from '@/components/admin/PlanCreateForm';
import { PlanEditorCard } from '@/components/admin/PlanEditorCard';
import { PlanEditorTitle } from '@/components/admin/PlanEditorTitle';
import { EventTypePlansHeader } from '@/components/admin/plans/EventTypePlansHeader';
import { EventTypePlansTable } from '@/components/admin/plans/EventTypePlansTable';
import { PlanModuleGrid } from '@/components/admin/plans/PlanModuleGrid';
import { PlanStatusFilter } from '@/components/admin/plans/PlanStatusFilter';
import { OldPlansOnlyBanners } from '@/components/admin/priceTable/OldPlansOnlyBanners';
import { OldPlansSection } from '@/components/admin/priceTable/OldPlansSection';
import { PriceTableRestoreModal } from '@/components/admin/priceTable/PriceTableRestoreModal';
import { TablePlanView } from '@/components/admin/priceTable/TablePlanView';
import { LoadingState } from '@/components/ui/LoadingState';
import { useEventTypePlansPane } from '@/hooks/useEventTypePlansPane';
import { useOldPlansPane } from '@/hooks/useOldPlansPane';
import type { PlansSectionState } from '@/hooks/usePlansSection';
import { adminErrorMessageKey } from '@/lib/adminUtils';
import type { PlatformEventTypeResponseDto } from '@/lib/api/types';

export function EventTypePlansPane({ eventType, section }: { eventType: PlatformEventTypeResponseDto; section: PlansSectionState }) {
    const t = useTranslations('AdminPage');
    const pane = useEventTypePlansPane(section.allPlans, section.selectEventType);
    const oldPlans = useOldPlansPane(eventType.eventTypeKey, section.plansUpdatedAt);
    const isOnSale = oldPlans.table?.status === 'ON_SALE';

    return (
        <div className="min-w-0 flex-1 space-y-5">
            {/* Header */}
            <EventTypePlansHeader eventType={eventType} onCreateAction={pane.openCreate} />

            {/* Save/create confirmation */}
            {pane.savedMessage && (
                <p role="status" className="rounded-lg bg-status-good-wash px-4 py-2.5 text-sm font-semibold text-status-good">
                    {pane.savedMessage}
                </p>
            )}

            {oldPlans.isLoading && <LoadingState label={t('plans.loading')} className="justify-start py-6" />}
            {oldPlans.error && <LoadError error={oldPlans.error} onRetryAction={oldPlans.retry} />}

            {/* Its prices are on sale: the plans it had before them, and the codes and add-ons left on those */}
            {oldPlans.table && isOnSale && (
                <>
                    <OldPlansOnlyBanners table={oldPlans.table} eventPlans={section.allPlans} />
                    <OldPlansSection
                        table={oldPlans.table}
                        onRestoreAction={oldPlans.openRestore}
                        onEditClickAction={pane.handleEditClick}
                        onDuplicateClickAction={pane.handleDuplicateClick}
                    />
                    <PriceTableRestoreModal open={oldPlans.isRestoreOpen} table={oldPlans.table} onCloseAction={oldPlans.closeRestore} />
                </>
            )}

            {/* Plans made by hand */}
            {!oldPlans.isLoading && !isOnSale && (
                <section className="rounded-xl border border-border bg-card">
                    <div className="flex flex-wrap items-center gap-3 border-b border-border p-3">
                        <PlanStatusFilter value={section.statusFilter} counts={section.statusCounts} onChangeAction={section.setStatusFilter} />
                    </div>
                    {section.moveError && (
                        <p className="px-4 pt-3 text-sm text-status-danger">{t(`errors.${adminErrorMessageKey(section.moveError)}`)}</p>
                    )}
                    <EventTypePlansTable
                        plans={section.visiblePlans}
                        allPlans={section.allPlans}
                        eventTypes={section.orderedEventTypes}
                        onEditClickAction={pane.handleEditClick}
                        onDuplicateClickAction={pane.handleDuplicateClick}
                        onSelectEventTypeAction={section.selectEventType}
                        canReorder={section.canReorder}
                        onMoveAction={section.movePlan}
                        onReorderAction={section.reorderPlan}
                    />
                </section>
            )}

            {/* Modules */}
            <PlanModuleGrid eventType={eventType} plans={section.handMadePlans} modules={section.modules} unlocks={section.unlocks} />

            <PlanCreateForm
                key={pane.duplicatePlan?.id ?? `new-plan-${eventType.eventTypeKey}`}
                open={pane.createOpen}
                onCloseAction={pane.closeCreate}
                onCreatedAction={pane.handleCreated}
                plans={section.allPlans}
                eventTypes={section.orderedEventTypes}
                modules={section.modules}
                scope="EVENT"
                sourcePlan={pane.duplicatePlan}
                initialEventTypeKey={eventType.eventTypeKey}
            />

            <AdminDrawer
                open={Boolean(pane.selectedPlan)}
                onClose={pane.closeEditor}
                closeLabel={t('cancel')}
                title={pane.selectedPlan ? <PlanEditorTitle plan={pane.selectedPlan} /> : ''}
                size={pane.selectedPlan?.product ? 'default' : 'modal'}
            >
                {/* A price table's plan is read-only */}
                {pane.selectedPlan?.product && <TablePlanView plan={pane.selectedPlan} modules={section.modules} />}
                {pane.selectedPlan && !pane.selectedPlan.product && (
                    <PlanEditorCard
                        key={`${pane.selectedPlan.id}:${pane.selectedPlan.moduleKeys.join(',')}`}
                        plan={pane.selectedPlan}
                        modules={section.modules}
                        eventTypes={section.orderedEventTypes}
                        paidServices={section.unlocks}
                        eventPlans={section.allPlans}
                        scope="EVENT"
                        onSavedAction={pane.handleSaved}
                        onOpenGridAction={pane.openGridFromEditor}
                        onOpenSiblingAction={pane.openSibling}
                    />
                )}
            </AdminDrawer>
        </div>
    );
}
