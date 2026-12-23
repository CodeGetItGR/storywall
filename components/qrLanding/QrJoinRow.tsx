import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { QR_CHOICE_ROW_CLASS, QrChoiceBody } from '@/components/qrLanding/QrChoiceBody';
import { AppLink } from '@/components/ui/AppLink';
import { trackFlow } from '@/lib/flowTracking';

interface QrJoinRowProps {
    icon: string;
    title: string;
    line: string | null;
    // Sign-up and log-in, both carrying the event's invite. Null with actions.
    accountHrefs: { register: string; login: string } | null;
    // Buttons in place of the row's own (the demo's plans and way back).
    actions?: ReactNode;
}

// Counted like the invite page's buttons.
function handleChooseRegister() {
    trackFlow({ name: 'Invite Choice', choice: 'register' });
}

function handleChooseLogin() {
    trackFlow({ name: 'Invite Choice', choice: 'login' });
}

export const QR_JOIN_PRIMARY_CLASS =
    'flex min-h-11 items-center justify-center rounded-full bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90';
export const QR_JOIN_LINK_CLASS =
    'mx-auto inline-flex min-h-11 items-center px-3 text-sm font-semibold text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink';

// Joining for a guest without an account: a row like the other choices, with its buttons always in view.
export function QrJoinRow({ icon, title, line, accountHrefs, actions }: QrJoinRowProps) {
    const t = useTranslations('QrCodePage');
    const tInvite = useTranslations('InviteOnboardingPage');

    return (
        <div className="flex flex-col pb-2">
            {/* Details */}
            <div className={QR_CHOICE_ROW_CLASS}>
                <QrChoiceBody icon={icon} title={title} line={line} />
            </div>

            {/* Actions */}
            <div className="flex flex-col px-2">
                {actions ??
                    (accountHrefs && (
                        <>
                            <AppLink href={accountHrefs.register} onClick={handleChooseRegister} className={QR_JOIN_PRIMARY_CLASS}>
                                {tInvite('createAccount')}
                            </AppLink>
                            <p className="mt-2 text-center text-xs text-ink-muted">{t('choices.freeAccount')}</p>
                            <AppLink href={accountHrefs.login} onClick={handleChooseLogin} className={QR_JOIN_LINK_CLASS}>
                                {tInvite('haveAccount')}
                            </AppLink>
                        </>
                    ))}
            </div>
        </div>
    );
}
