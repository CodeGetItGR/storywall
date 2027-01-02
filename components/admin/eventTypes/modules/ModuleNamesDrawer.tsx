'use client';

import { useTranslations } from 'next-intl';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { LoadError } from '@/components/admin/eventTypes/LoadError';
import { ModuleNamesRow } from '@/components/admin/eventTypes/modules/ModuleNamesRow';
import { MainButton, QuietButton } from '@/components/admin/priceTable/PriceTableButtons';
import { PriceTableDiscardModal } from '@/components/admin/priceTable/PriceTableDiscardModal';
import { LoadingState } from '@/components/ui/LoadingState';
import { useModuleNames } from '@/hooks/useModuleNames';
import type { EventTypeConvention } from '@/lib/api/types';

const FORM_ID = 'module-names-form';

// What every module is called on one event type. Mounted anew each time it opens.
export function ModuleNamesDrawer({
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
    const names = useModuleNames(eventTypeKey, onCloseAction);

    function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        void names.save();
    }

    return (
        <AdminDrawer
            open={open}
            onClose={onCloseAction}
            onClosed={onClosedAction}
            closeLabel={t('cancel')}
            closeDisabled={names.isSaving}
            canClose={names.guard.canClose}
            size="wide"
            title={t('eventTypesPage.modules.names.title')}
            footer={
                <>
                    <p className="text-[13.5px] text-ink-muted">{t('eventTypesPage.modules.names.empty')}</p>
                    <div className="ml-auto flex gap-2">
                        <QuietButton onClick={names.guard.close} disabled={names.isSaving}>
                            {t('cancel')}
                        </QuietButton>
                        <MainButton type="submit" form={FORM_ID} disabled={!names.canSave}>
                            {t('save')}
                        </MainButton>
                    </div>
                </>
            }
        >
            {names.isLoading && <LoadingState label={t('eventTypes.moduleCopy.loading')} className="min-h-48" />}
            {names.loadError && names.rows.length === 0 && <LoadError error={names.loadError} onRetryAction={names.retry} />}
            {/* One row per module */}
            <form id={FORM_ID} onSubmit={handleSubmit} className="divide-y divide-border/70">
                {names.rows.map((row) => (
                    <ModuleNamesRow key={row.moduleKey} row={row} isLocked={names.isSaving} onChangeAction={names.change} />
                ))}
            </form>
            {/* Closing with something typed */}
            <PriceTableDiscardModal
                open={names.guard.isAsking}
                body={t('eventTypesPage.modules.names.discardBody')}
                onDiscardAction={names.guard.discard}
                onKeepAction={names.guard.keep}
            />
        </AdminDrawer>
    );
}
