'use client';

import { HeartCrack } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { VisitorStatusScreen } from '@/components/feed/visitor/VisitorStatusScreen';
import { AppLink } from '@/components/ui/AppLink';
import { routes } from '@/lib/routes';

type VisitorTrialGoneProps = {
    // The address it was asked at, to come back to after signing in.
    trialId: string | null;
    signedIn: boolean;
};

// An invitation that can't be opened. It may have expired, be another browser's or account's, or never have been there:
// the server doesn't say which, so neither does this.
export function VisitorTrialGone({ trialId, signedIn }: VisitorTrialGoneProps) {
    const t = useTranslations('InvitationTrial.gone');
    const tEditor = useTranslations('InvitationEditor');

    return (
        <VisitorStatusScreen
            icon={HeartCrack}
            title={t('title')}
            text={
                <>
                    <p className="max-w-sm text-sm leading-relaxed text-ink-muted">{signedIn ? t('signedIn') : t('signedOut')}</p>
                    {/* Sign in */}
                    {!signedIn && (
                        <AppLink
                            href={routes.auth.login({ next: trialId && routes.tryTrial(trialId) })}
                            className="mt-3 inline-flex min-h-10 items-center px-3 text-sm font-semibold text-ink underline underline-offset-4"
                        >
                            {tEditor('signIn')}
                        </AppLink>
                    )}
                </>
            }
            action={{ href: routes.landing, label: t('startAgain') }}
        />
    );
}
