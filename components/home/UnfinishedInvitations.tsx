'use client';

import { Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { AppLink } from '@/components/ui/AppLink';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { useDeleteUnfinishedInvitation } from '@/hooks/useUnfinishedInvitations';
import { formatDate } from '@/lib/datetime';
import type { InvitationTrialSummaryDto } from '@/lib/invitationTrial/types';
import { routes } from '@/lib/routes';

const HEADING_ID = 'home-unfinished-heading';

// Designs this account hasn't published yet.
export function UnfinishedInvitations({ invitations }: { invitations: InvitationTrialSummaryDto[] }) {
    const t = useTranslations('InvitationTrial');
    const tEditor = useTranslations('InvitationEditor');
    const { isAsking, isDeleting, error, ask, cancel, confirm } = useDeleteUnfinishedInvitation();

    return (
        <section aria-labelledby={HEADING_ID} className="flex flex-col gap-3">
            {/* Heading */}
            <h2 id={HEADING_ID} className="px-1 text-xs font-semibold tracking-wide text-ink-faint uppercase">
                {t('unfinished.heading')}
            </h2>

            {/* Invitations */}
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card/60">
                {invitations.map((invitation) => (
                    <UnfinishedInvitation key={invitation.id} invitation={invitation} onDelete={ask} />
                ))}
            </ul>

            {/* Delete confirmation */}
            <ConfirmActionModal
                open={isAsking}
                title={t('delete.title')}
                body={
                    <>
                        {t('delete.body')}
                        {error && (
                            <p role="alert" className="mt-2 text-rose-600">
                                {error}
                            </p>
                        )}
                    </>
                }
                confirmLabel={tEditor('delete')}
                cancelLabel={tEditor('cancel')}
                showCloseButton={false}
                isConfirming={isDeleting}
                onCloseAction={cancel}
                onConfirmAction={confirm}
            />
        </section>
    );
}

type UnfinishedInvitationProps = { invitation: InvitationTrialSummaryDto; onDelete: (id: string) => void };

function UnfinishedInvitation({ invitation: { id, title, themeName, expiresAt }, onDelete }: UnfinishedInvitationProps) {
    const locale = useLocale();
    const t = useTranslations('InvitationTrial.unfinished');
    const tPlan = useTranslations('CreateEventPage.wizard.plan');
    const tEditor = useTranslations('InvitationEditor');
    const name = title?.trim() || themeName;
    const askToDelete = useCallback(() => onDelete(id), [id, onDelete]);
    const nameId = `unfinished-${id}`;

    return (
        <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            {/* Name */}
            <div className="min-w-0 flex-1">
                <h3 id={nameId} className="text-[15px] font-semibold wrap-break-word text-ink">
                    {name}
                </h3>
                <p className="mt-0.5 text-xs text-ink-muted">{t('deletedOn', { date: formatDate(locale, expiresAt, { dateStyle: 'long' }) })}</p>
            </div>

            {/* Actions */}
            <div className="flex shrink-0 items-center gap-2">
                <AppLink
                    href={routes.tryTrial(id)}
                    aria-describedby={nameId}
                    className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-white focus-ring sm:flex-none"
                >
                    {tPlan('continue')}
                </AppLink>
                <button
                    type="button"
                    onClick={askToDelete}
                    aria-label={tEditor('delete')}
                    aria-describedby={nameId}
                    className="flex size-11 items-center justify-center rounded-full text-ink-muted focus-ring hover:text-ink"
                >
                    <Trash2 className="size-5" aria-hidden="true" />
                </button>
            </div>
        </li>
    );
}
