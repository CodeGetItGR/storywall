'use client';

import { useTranslations } from 'next-intl';

import { SetupChoice } from '@/components/feed/setup/SetupChoice';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// Whether the partner linked to the event may be shown in its feed: the notice in full, then the answer.
export function PartnerStep({ wizard }: SetupFormProps) {
    const t = useTranslations('PartnerBrandingPrompt');
    const { notice, choice, pick } = wizard.partner;
    const partner = notice?.displayName ?? '';

    return (
        <div>
            {/* Notice */}
            <p className="text-sm leading-normal text-ink">{t('body', { partner })}</p>

            {/* Answer */}
            <div role="radiogroup" aria-label={t('title', { partner })} className="mt-4 flex flex-wrap gap-2">
                <SetupChoice value="accept" checked={choice === 'accept'} onPick={pick}>
                    {t('accept')}
                </SetupChoice>
                <SetupChoice value="decline" checked={choice === 'decline'} onPick={pick}>
                    {t('decline')}
                </SetupChoice>
            </div>
        </div>
    );
}
