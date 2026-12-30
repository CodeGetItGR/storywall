'use client';

import { useTranslations } from 'next-intl';

import { PlanEditorAddonsSection } from '@/components/admin/PlanEditorAddonsSection';
import { PlanEditorAnchors } from '@/components/admin/PlanEditorAnchors';
import { PlanEditorAvailabilitySection } from '@/components/admin/PlanEditorAvailabilitySection';
import { PlanEditorDangerSection } from '@/components/admin/PlanEditorDangerSection';
import { PlanEditorDetailsSection } from '@/components/admin/PlanEditorDetailsSection';
import { PlanEditorDurationsSection } from '@/components/admin/PlanEditorDurationsSection';
import { PlanEditorFooter } from '@/components/admin/PlanEditorFooter';
import { PlanEditorLimitsSection } from '@/components/admin/PlanEditorLimitsSection';
import { PlanEditorModulesSummary } from '@/components/admin/PlanEditorModulesSummary';
import { PlanEditorPricingSection } from '@/components/admin/PlanEditorPricingSection';
import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import { PlanProblemList } from '@/components/admin/plans/PlanProblemList';
import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { PlanSaveSummary } from '@/components/admin/PlanSaveSummary';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { usePlanEditorCard, type UsePlanEditorCardArgs } from '@/hooks/usePlanEditorCard';

function noop() {}

export function PlanEditorCard(props: UsePlanEditorCardArgs) {
    const t = useTranslations('AdminPage');
    const { plan } = props;
    const { formRef, ...editor } = usePlanEditorCard(props);
    const { editorId } = editor;

    return (
        <article className="min-w-0">
            <div className="md:grid md:grid-cols-[160px_minmax(0,1fr)] md:gap-x-8">
                {/* Anchors */}
                <PlanEditorAnchors anchors={editor.anchors} active={editor.activeAnchor} />

                <div className="min-w-0">
                    {/* Problems and notices */}
                    <div className="space-y-2">
                        <PlanProblemList lines={editor.problemLines} />
                        <PlanNotices lines={editor.noticeLines} />
                    </div>

                    {/* Form */}
                    <form ref={formRef} id={`${editorId}-form`} onSubmit={editor.handleSubmit} onChange={editor.handleFormChange}>
                        <PlanEditorDetailsSection
                            id={`${editorId}-details`}
                            plan={plan}
                            eventTypes={editor.orderedEventTypes}
                            siblings={editor.siblings}
                            onOpenSiblingAction={editor.onOpenSiblingAction}
                        />
                        <PlanEditorAvailabilitySection
                            id={`${editorId}-availability`}
                            plan={plan}
                            visibility={editor.visibility}
                            isMakingDefault={editor.updatePlan.mutation.isPending}
                            onVisibilityChangeAction={editor.handleVisibilityChange}
                            isGiftable={editor.isGiftable}
                            onGiftableChangeAction={editor.handleGiftableChange}
                            onMakeDefaultAction={editor.handleMakeDefaultClick}
                        />
                        <PlanEditorLimitsSection
                            id={`${editorId}-limits`}
                            limits={editor.limits}
                            takesGuests={plan.moduleKeys.includes('posts')}
                            onLimitsChangeAction={editor.handleLimitsChange}
                        />
                        {editor.isEvent && <PlanEditorDurationsSection id={`${editorId}-durations`} editor={editor.durations} />}
                        <PlanEditorPricingSection id={`${editorId}-pricing`} plan={plan} />
                        <PlanEditorModulesSummary
                            id={`${editorId}-modules`}
                            included={plan.moduleKeys.length}
                            total={editor.orderedModules.length}
                            onOpenGridAction={editor.onOpenGridAction ?? noop}
                        />
                        <PlanEditorAddonsSection
                            id={`${editorId}-addons`}
                            plan={plan}
                            orderedModules={editor.orderedModules}
                            moduleUnlocks={editor.moduleUnlocks}
                            unlockDraft={editor.unlockDraft}
                            onOpenUnlockEditorAction={editor.openUnlockEditor}
                            onCloseUnlockEditorAction={editor.closeUnlockEditor}
                            onUpdateUnlockDraftAction={editor.updateUnlockDraft}
                            onCreateUnlockAction={editor.handleCreateUnlockClick}
                            canCreateUnlock={editor.canCreateUnlock}
                            isCreatingUnlock={editor.createPaidService.mutation.isPending}
                            onUnlockAction={editor.handleUnlockAction}
                            isUpdatingUnlocks={editor.updatePaidService.mutation.isPending}
                        />
                        <PlanEditorDangerSection
                            id={`${editorId}-danger`}
                            isDeleting={editor.deletePlan.mutation.isPending}
                            onDeleteOpenAction={editor.handleDeleteOpenClick}
                        />
                    </form>

                    {/* Error: an open confirmation shows its own */}
                    {!editor.pendingSave && <PlanRequestError error={editor.error} className="mt-3" />}
                </div>
            </div>

            {/* Footer */}
            <PlanEditorFooter
                footerSlot={editor.footerSlot}
                formId={`${editorId}-form`}
                canSave={editor.canSave}
                isSaving={editor.isSaving}
                changeCount={editor.changeCount}
            />

            {/* Confirmations */}
            <ConfirmActionModal
                open={editor.makeDefaultOpen}
                onCloseAction={editor.handleMakeDefaultClose}
                title={t('plans.makeDefaultConfirmTitle', { plan: plan.name })}
                body={t('plans.makeDefaultConfirmBody')}
                cancelLabel={t('cancel')}
                confirmLabel={t('plans.makeDefault')}
                isConfirming={editor.updatePlan.mutation.isPending}
                onConfirmAction={editor.handleMakeDefaultConfirm}
                tone="default"
            />
            <ConfirmActionModal
                open={Boolean(editor.pendingSave)}
                onCloseAction={editor.handleSaveClose}
                title={t('plans.saveConfirmTitle', { plan: plan.name })}
                body={
                    <>
                        <PlanSaveSummary pendingSave={editor.pendingSave} />
                        <PlanRequestError error={editor.updatePlan.mutation.error} className="mt-4" />
                    </>
                }
                cancelLabel={t('cancel')}
                confirmLabel={t('save')}
                isConfirming={editor.isSaving}
                onConfirmAction={editor.handleSaveConfirm}
                tone="default"
                size="md"
            />
            <ConfirmActionModal
                open={editor.deleteOpen}
                onCloseAction={editor.handleDeleteClose}
                title={t('plans.deleteConfirmTitle', { plan: plan.name })}
                body={t('plans.deleteConfirmBody')}
                cancelLabel={t('cancel')}
                confirmLabel={t('plans.delete')}
                isConfirming={editor.deletePlan.mutation.isPending}
                onConfirmAction={editor.handleDeleteConfirm}
            />
        </article>
    );
}
