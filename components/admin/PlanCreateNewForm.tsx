'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { AdminField, adminInputClass } from '@/components/admin/AdminField';
import { AdminSection } from '@/components/admin/AdminSection';
import { AdminSwitch } from '@/components/admin/AdminSwitch';
import { PlanCreateAssignments } from '@/components/admin/PlanCreateAssignments';
import { PlanCreateDurations } from '@/components/admin/PlanCreateDurations';
import { PlanLimitFields } from '@/components/admin/PlanLimitFields';
import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { VisibilitySegmentedControl } from '@/components/admin/VisibilitySegmentedControl';
import { usePlanCreateForm, type UsePlanCreateFormArgs } from '@/hooks/usePlanCreateForm';
import type { BillingPeriod } from '@/lib/api/types';

const BILLING_PERIODS: BillingPeriod[] = ['ONE_TIME'];

export function PlanCreateNewForm({ open, ...args }: { open: boolean } & UsePlanCreateFormArgs) {
    const t = useTranslations('AdminPage');
    const { formRef, ...form } = usePlanCreateForm(args);
    const { assignments, isEvent, savedPlan } = form;

    return (
        <AdminDrawer
            open={open}
            onClose={form.handleClose}
            closeDisabled={form.isSaving}
            closeLabel={t('cancel')}
            title={t('plans.create.title')}
            subtitle={t('plans.create.subtitle')}
            footer={
                <>
                    <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ink-muted">{args.scope}</span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={form.handleClose}
                            disabled={form.isSaving}
                            className="min-h-9 rounded-md border border-border px-3.5 text-sm font-semibold text-ink-muted disabled:opacity-50"
                        >
                            {t('cancel')}
                        </button>
                        <button
                            type="submit"
                            form="plan-create-form"
                            disabled={!form.canSubmit}
                            className="inline-flex min-h-9 items-center gap-2 rounded-md bg-ink px-3.5 text-sm font-semibold text-white disabled:opacity-50"
                        >
                            {form.isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                            {t('plans.create.submit')}
                        </button>
                    </div>
                </>
            }
        >
            <form id="plan-create-form" ref={formRef} onSubmit={form.handleSubmit} className="space-y-5">
                {/* Identity */}
                <AdminSection title={t('plans.sections.identity')}>
                    <div className="grid grid-cols-2 gap-2.5">
                        <AdminField label={t('fields.name')} required hint={form.nameWarning} hintTone="warn" className="col-span-2">
                            <input
                                required
                                name="name"
                                maxLength={100}
                                value={form.name}
                                onChange={form.handleNameChange}
                                className={adminInputClass()}
                            />
                        </AdminField>
                        <AdminField label={t('fields.code')} required hint={t('fields.codeHint')} className="col-span-2">
                            <input
                                required
                                name="code"
                                placeholder="ENTERPRISE"
                                pattern="[A-Z0-9_]+"
                                maxLength={30}
                                readOnly={savedPlan !== null}
                                value={form.code}
                                onChange={form.handleCodeChange}
                                spellCheck={false}
                                className={adminInputClass('font-mono read-only:text-ink-faint')}
                            />
                        </AdminField>
                        <AdminField label={t('fields.description')} optional className="col-span-2">
                            <input name="description" className={adminInputClass()} />
                        </AdminField>
                    </div>
                </AdminSection>

                {/* Limits */}
                {isEvent && (
                    <AdminSection title={t('plans.sections.limits')}>
                        <PlanLimitFields limits={form.limits} takesGuests={form.takesGuests} onChangeAction={form.setLimits} />
                    </AdminSection>
                )}

                {/* Durations */}
                {isEvent && <PlanCreateDurations durations={form.durations} />}

                {/* Pricing */}
                <AdminSection title={t('plans.sections.pricing')}>
                    <div className="grid grid-cols-2 gap-2.5">
                        {!isEvent && (
                            <AdminField label={t('fields.price')} optional className="col-span-1">
                                <input name="price" type="number" min={0} step="0.01" placeholder="499" className={adminInputClass('max-w-32')} />
                            </AdminField>
                        )}
                        {/* Every duration of an EVENT plan is sold in this currency. */}
                        <AdminField
                            label={t('fields.priceCurrency')}
                            required={isEvent}
                            optional={!isEvent}
                            hint={isEvent ? t('fields.priceCurrencyEventHint') : undefined}
                            className="col-span-1"
                        >
                            <input
                                name="priceCurrency"
                                required={isEvent}
                                maxLength={3}
                                value={form.currency}
                                onChange={form.handleCurrencyChange}
                                placeholder="EUR"
                                className={adminInputClass('max-w-20')}
                            />
                        </AdminField>
                        <AdminField label={t('fields.billingPeriod')} optional className="col-span-2">
                            <select name="billingPeriod" defaultValue="" className={adminInputClass('max-w-40')}>
                                {/* A saved period can be changed but not emptied */}
                                {!savedPlan?.billingPeriod && <option value="">{t('none')}</option>}
                                {BILLING_PERIODS.map((item) => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </AdminField>
                    </div>
                </AdminSection>

                {/* Promotion */}
                <AdminSection title={t('plans.sections.promotion')} description={t('plans.sections.promotionHint')}>
                    <div className="grid grid-cols-2 gap-2.5">
                        <AdminField label={t('fields.discountPercent')} optional className="col-span-1">
                            <input name="discountPercent" type="number" min={0} max={100} step="0.01" className={adminInputClass('max-w-24')} />
                        </AdminField>
                        <AdminField label={t('fields.discountLabel')} optional className="col-span-1">
                            <input name="discountLabel" maxLength={100} className={adminInputClass()} />
                        </AdminField>
                        <AdminField label={t('fields.discountStartsAt')} optional hint={t('fields.discountBoundHint')} className="col-span-1">
                            <input name="discountStartsAt" type="datetime-local" className={adminInputClass()} />
                        </AdminField>
                        <AdminField label={t('fields.discountEndsAt')} optional hint={t('fields.discountEndsAtHint')} className="col-span-1">
                            <input name="discountEndsAt" type="datetime-local" className={adminInputClass()} />
                        </AdminField>
                    </div>
                </AdminSection>

                {/* Availability */}
                <AdminSection title={t('plans.sections.availability')}>
                    <label className="flex min-h-10 cursor-pointer items-center gap-2 border-b border-border/70 py-2 text-sm font-semibold text-ink-muted">
                        <input type="checkbox" name="isDefault" className="h-4 w-4 accent-primary" />
                        <span>{t('fields.isDefault')}</span>
                    </label>
                    <VisibilitySegmentedControl
                        title={t('fields.visibility')}
                        value={form.visibility}
                        onChangeAction={form.setVisibility}
                        labels={{ LIVE: t('fields.visibilityLive'), HIDDEN: t('fields.visibilityHidden'), ARCHIVED: t('fields.visibilityArchived') }}
                        hints={{
                            LIVE: t('fields.visibilityLiveHint'),
                            HIDDEN: t('fields.visibilityHiddenHint'),
                            ARCHIVED: t('fields.visibilityArchivedHint'),
                        }}
                    />
                    {/* Gifting (EVENT plans only) */}
                    {isEvent && (
                        <div className="mt-4 overflow-hidden rounded-md border border-border/70">
                            <AdminSwitch
                                label={t('fields.isGiftable')}
                                description={t('fields.isGiftableHint')}
                                checked={form.isGiftable}
                                onCheckedChangeAction={form.setIsGiftable}
                            />
                        </div>
                    )}
                </AdminSection>

                {/* Event type and modules */}
                {isEvent && (
                    <PlanCreateAssignments
                        eventTypeKey={assignments.eventTypeKey}
                        moduleKeys={assignments.moduleKeys}
                        lockedModuleKeys={assignments.lockedModuleKeys}
                        eventTypes={assignments.orderedEventTypes}
                        modules={assignments.orderedModules}
                        eventTypeLocked={Boolean(args.initialEventTypeKey) || savedPlan !== null}
                        onEventTypeSelectAction={assignments.handleEventTypeSelect}
                        onModuleChangeAction={assignments.handleModuleChange}
                    />
                )}

                {/* Notices */}
                <PlanNotices lines={form.noticeLines} />

                {/* What a failed save left behind, and why it failed */}
                {savedPlan && form.error && (
                    <p className="text-sm font-semibold text-ink">{t('plans.create.savedHidden', { plan: savedPlan.name })}</p>
                )}
                <PlanRequestError error={form.error} />
            </form>
        </AdminDrawer>
    );
}
