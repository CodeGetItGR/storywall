'use client';

import { useTranslations } from 'next-intl';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { SharedPricesFields } from '@/components/admin/eventTypes/shared/SharedPricesFields';
import { SharedPricesResult } from '@/components/admin/eventTypes/shared/SharedPricesResult';
import { PlanProblemList } from '@/components/admin/plans/PlanProblemList';
import { MainButton, QuietButton } from '@/components/admin/priceTable/PriceTableButtons';
import { PriceTableDiscardModal } from '@/components/admin/priceTable/PriceTableDiscardModal';
import { useAdminEventTypeLabel } from '@/hooks/useAdminEventTypeLabel';
import { useSharedPrices } from '@/hooks/useSharedPrices';
import type { PriceSettingsDto, PriceTableResponseDto } from '@/lib/api/types';
import type { SharedPriceBlock } from '@/lib/sharedPriceForm';

const FORM_ID = 'shared-prices-form';

// Changing a shared number, next to what it does to every event type. Mounted anew each time it opens.
export function SharedPricesDrawer({
    open,
    block,
    settings,
    tables,
    onCloseAction,
    onClosedAction,
}: {
    open: boolean;
    block: SharedPriceBlock;
    settings: PriceSettingsDto;
    // Of the event types on sale.
    tables: PriceTableResponseDto[];
    onCloseAction: () => void;
    onClosedAction: () => void;
}) {
    const t = useTranslations('AdminPage');
    const eventTypeName = useAdminEventTypeLabel();
    const shared = useSharedPrices({ settings, block, tables, eventTypeName, onCloseAction });

    return (
        <AdminDrawer
            open={open}
            onClose={onCloseAction}
            onClosed={onClosedAction}
            closeLabel={t('cancel')}
            closeDisabled={shared.isSaving}
            canClose={shared.guard.canClose}
            size="split"
            title={t(`eventTypesPage.shared.blocks.${block}`)}
            footer={
                <div className="ml-auto flex gap-2">
                    <QuietButton onClick={shared.guard.close} disabled={shared.isSaving}>
                        {t('cancel')}
                    </QuietButton>
                    <MainButton type="submit" form={FORM_ID} disabled={!shared.canSave}>
                        {t('plans.priceTable.putOnSale')}
                    </MainButton>
                </div>
            }
        >
            <div className="grid flex-1 content-start items-start gap-8 md:grid-cols-[280px_minmax(0,1fr)]">
                {/* The numbers */}
                <SharedPricesFields formId={FORM_ID} shared={shared} />
                {/* What they do */}
                <SharedPricesResult block={block} rows={shared.rows} text={shared.text} eventTypeName={eventTypeName} />
            </div>
            {/* What stops the save */}
            {shared.problems.length > 0 && (
                <div role="alert" className="rounded-lg bg-status-danger-wash px-3 py-2">
                    <PlanProblemList lines={shared.problems} />
                </div>
            )}
            <PriceTableDiscardModal open={shared.guard.isAsking} onDiscardAction={shared.guard.discard} onKeepAction={shared.guard.keep} />
        </AdminDrawer>
    );
}
