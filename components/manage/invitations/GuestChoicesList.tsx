'use client';

import { Camera, type LucideIcon, Mail, Pencil, PenLine, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { AppLink } from '@/components/ui/AppLink';
import type { GuestChoiceRow } from '@/lib/invitationsQr';

// Each row's icon, and its title and line on the scan page (QrCodePage keys).
const ROWS: Record<GuestChoiceRow, { icon: LucideIcon; title: string; line: string | null }> = {
    join: { icon: Users, title: 'choices.join', line: 'choices.eventHint' },
    invitation: { icon: Mail, title: 'choices.invitation', line: null },
    upload: { icon: Camera, title: 'guestCode.uploadButton', line: 'choices.uploadLine' },
    wish: { icon: PenLine, title: 'guestCode.wishButton', line: 'choices.wishLine' },
};

// "What guests see": what scanning the event's code offers. invitationEditHref: where Edit on the
// invitation's row leads, null for someone who can't edit it.
export function GuestChoicesList({ rows, invitationEditHref }: { rows: GuestChoiceRow[]; invitationEditHref: string | null }) {
    const t = useTranslations('ManagePage');
    const tScan = useTranslations('QrCodePage');

    return (
        <section aria-labelledby="guest-choices-heading" className="flex flex-col gap-1.5">
            {/* Header */}
            <h2 id="guest-choices-heading" className="text-[17px] font-bold text-ink">
                {t('invitationsQr.guestsSee')}
            </h2>

            {/* Choices */}
            <ul>
                {rows.map((row) => {
                    const { icon: Icon, title, line } = ROWS[row];

                    return (
                        <li key={row} className="flex items-center gap-3 border-t border-border py-3">
                            <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
                                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                            </span>
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <span className="text-[15px] font-bold text-ink">{tScan(title)}</span>
                                {line && <span className="text-[13px] text-ink-muted">{tScan(line)}</span>}
                            </span>

                            {/* Edit */}
                            {row === 'invitation' && invitationEditHref && (
                                <AppLink
                                    href={invitationEditHref}
                                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-xs font-semibold text-white transition-colors hover:bg-ink/90"
                                >
                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                    {t('invitation.edit')}
                                </AppLink>
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
