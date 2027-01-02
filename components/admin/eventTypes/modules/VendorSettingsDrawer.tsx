'use client';

import { useTranslations } from 'next-intl';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { LoadError } from '@/components/admin/eventTypes/LoadError';
import { PlanModuleConfigFields } from '@/components/admin/plans/PlanModuleConfigFields';
import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { MainButton, QuietButton } from '@/components/admin/priceTable/PriceTableButtons';
import { PriceTableDiscardModal } from '@/components/admin/priceTable/PriceTableDiscardModal';
import { LoadingState } from '@/components/ui/LoadingState';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import { useVendorSettings } from '@/hooks/useVendorSettings';
import type { EventTypeConvention } from '@/lib/api/types';

const FORM_ID = 'vendor-settings-form';
const NO_KEYS: string[] = [];
// Every vendors number is required and none is a switch.
const noop = () => {};

// How many vendors an event of the type can have, which kinds, and for how long. Mounted anew each time it opens.
export function VendorSettingsDrawer({
    eventTypeKey,
    open,
    onCloseAction,
    onClosedAction,
}: {
    eventTypeKey: EventTypeConvention;
    open: boolean;
    onCloseAction: () => void;
    onClosedAction: () => void;
}) {
    const t = useTranslations('AdminPage');
    const vendors = useVendorSettings(eventTypeKey, onCloseAction);
    const title = useModuleCopy(eventTypeKey)('vendors').name;

    function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (vendors.canSave) vendors.save();
    }

    return (
        <AdminDrawer
            open={open}
            onClose={onCloseAction}
            onClosed={onClosedAction}
            closeLabel={t('cancel')}
            closeDisabled={vendors.isSaving}
            canClose={vendors.guard.canClose}
            title={title}
            footer={
                <div className="ml-auto flex gap-2">
                    <QuietButton onClick={vendors.guard.close} disabled={vendors.isSaving}>
                        {t('cancel')}
                    </QuietButton>
                    <MainButton type="submit" form={FORM_ID} disabled={!vendors.canSave}>
                        {t('save')}
                    </MainButton>
                </div>
            }
        >
            {vendors.isLoading && <LoadingState label={t('eventTypes.moduleCopy.loading')} className="min-h-48" />}
            {vendors.loadError && !vendors.typed && <LoadError error={vendors.loadError} onRetryAction={vendors.retry} />}
            {vendors.typed && (
                <form id={FORM_ID} onSubmit={handleSubmit}>
                    <PlanModuleConfigFields
                        fields={vendors.fields}
                        draft={vendors.typed}
                        limitedKeys={NO_KEYS}
                        lockedOnKeys={NO_KEYS}
                        errors={vendors.errors}
                        onLimitModeChangeAction={noop}
                        onLimitValueChangeAction={vendors.change}
                        onSwitchChangeAction={noop}
                        onTypeChangeAction={vendors.changeType}
                    />
                </form>
            )}
            <PlanRequestError error={vendors.saveError} />
            {/* Closing with something changed */}
            <PriceTableDiscardModal
                open={vendors.guard.isAsking}
                body={t('eventTypesPage.modules.discardSettings')}
                onDiscardAction={vendors.guard.discard}
                onKeepAction={vendors.guard.keep}
            />
        </AdminDrawer>
    );
}
