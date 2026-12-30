'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ChangeEvent } from 'react';

import { EmailPreviewFrame } from '@/components/admin/emails/EmailPreviewFrame';
import { useCreateEventFieldLabels } from '@/hooks/useCreateEventFieldLabels';
import { useLocalizedText } from '@/hooks/useLocalizedText';
import type { ProvisionEventForm } from '@/hooks/useProvisionEventForm';
import type { ProvisionHost } from '@/lib/adminAccountProvisioning';
import type { EventTypeConvention } from '@/lib/api/types';
import { formatDate } from '@/lib/datetime';
import { maskIban } from '@/lib/giftAccount';

export function ProvisionEventReview({ form, host }: { form: ProvisionEventForm; host: ProvisionHost }) {
    const t = useTranslations('AdminPage.accounts.provision');
    const tAdmin = useTranslations('AdminPage');
    const tSettings = useTranslations('ManagePage.settings.fields');
    const locale = useLocale();
    const localizedText = useLocalizedText();
    const fieldLabels = useCreateEventFieldLabels(form.selectedEventType as EventTypeConvention);
    const eventType = form.eventTypes.find((item) => item.eventTypeKey === form.selectedEventType);
    const hostName = [host.firstName, host.lastName].filter(Boolean).join(' ') || host.email || t('unnamedHost');

    const subtitle = form.subtitle.trim();
    const description = form.description.trim();
    const scheduleTitles = form.planHasSchedule ? form.schedule.items.map((item) => item.title.trim()) : [];
    const gift = form.planHasGiftAccount ? form.giftAccount.toRequest() : undefined;
    const rsvpDeadline = form.planHasRsvp ? form.rsvpDeadline : '';
    const theme = form.selectedThemePreset;

    // Optional fields show only when set.
    const rows: [string, string][] = [
        [t('reviewHost'), hostName],
        [fieldLabels.title, form.title.trim()],
        ...(subtitle ? [[tSettings('subtitle'), subtitle] as [string, string]] : []),
        ...(description ? [[t('reviewDescription'), description] as [string, string]] : []),
        [t('reviewType'), eventType ? localizedText(eventType.name, eventType.eventTypeKey) : form.selectedEventType],
        ...(form.startAt
            ? [[fieldLabels.startAt, formatDate(locale, form.startAt, { dateStyle: 'medium', timeStyle: 'short' })] as [string, string]]
            : []),
        ...(form.endAt
            ? [[tSettings('endAt'), formatDate(locale, form.endAt, { dateStyle: 'medium', timeStyle: 'short' })] as [string, string]]
            : []),
        ...(rsvpDeadline
            ? [[t('reviewRsvpDeadline'), formatDate(locale, rsvpDeadline, { dateStyle: 'medium', timeStyle: 'short' })] as [string, string]]
            : []),
        [t('reviewPlan'), form.selectedPlan?.name ?? ''],
        [t('reviewDuration'), form.duration.selectedOption ? tAdmin('plans.columns.months', { count: form.duration.selectedOption.months }) : ''],
        ...(theme ? [[t('reviewTheme'), localizedText(theme.name, theme.key)] as [string, string]] : []),
        [t('reviewVisibility'), t(`visibilityOption.${form.visibility}`)],
        ...(scheduleTitles.length > 0 ? [[t('scheduleSection'), scheduleTitles.join('\n')] as [string, string]] : []),
        ...(gift ? [[t('giftSection'), `${maskIban(gift.iban)}\n${gift.accountHolder}`] as [string, string]] : []),
        // Vendors settings changed from the plan's.
        ...form.vendorSettings.changes.map((change) => [change.label, change.value] as [string, string]),
    ];

    function handleNotifyHostChange(event: ChangeEvent<HTMLInputElement>) {
        form.setNotifyHost(event.target.checked);
    }

    return (
        <div className="space-y-7">
            {/* Review */}
            <section aria-labelledby="provision-review-heading">
                <h3 id="provision-review-heading" className="text-xs font-bold tracking-wide text-ink-faint uppercase">
                    {t('reviewTitle')}
                </h3>
                <dl className="mt-3 divide-y divide-border">
                    {rows.map(([label, value]) => (
                        <div key={label} className="grid grid-cols-[9rem_1fr] gap-5 py-3.5 text-sm">
                            <dt className="text-ink-faint">{label}</dt>
                            <dd className="text-right font-semibold break-words whitespace-pre-line text-ink">{value}</dd>
                        </div>
                    ))}
                </dl>
            </section>

            {form.canNotifyHost ? (
                <section className="space-y-4 border-t border-border pt-5">
                    {/* Notify */}
                    <label className="flex items-center gap-3 text-sm font-semibold text-ink">
                        <input type="checkbox" checked={form.notifyHost} onChange={handleNotifyHostChange} className="h-4 w-4 accent-primary" />
                        {t('notifyHost')}
                    </label>

                    {/* Preview */}
                    {form.notifyHost ? (
                        <EmailPreviewFrame preview={form.welcomePreview} isLoading={form.isWelcomePreviewLoading} error={form.welcomePreviewError} />
                    ) : null}
                </section>
            ) : null}

            {/* Vendors turned on */}
            {form.vendorSettings.turnsVendorsOn ? (
                <p className="rounded-lg bg-status-warn-wash px-4 py-3 text-sm leading-6 text-status-warn">{t('vendorSettingsTurnOn')}</p>
            ) : null}

            {/* Activation notice */}
            <p className="rounded-lg bg-canvas px-4 py-3 text-sm leading-6 text-ink-muted">{t('activeNotice')}</p>
            {form.error ? (
                <p role="alert" className="rounded-lg bg-status-danger-wash px-4 py-3 text-sm text-status-danger">
                    {form.error}
                </p>
            ) : null}
        </div>
    );
}
