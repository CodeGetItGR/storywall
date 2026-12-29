'use client';

import { useTranslations } from 'next-intl';

import { SetupChoices } from '@/components/feed/setup/SetupChoices';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// Whether the partner linked to the event may be shown in its feed: the notice in full, then the answer.
export function PartnerStep({ wizard }: SetupFormProps) {
    const t = useTranslations('PartnerBrandingPrompt');
    const { notice, choice, pick } = wizard.partner;
    const partner = notice?.displayName ?? '';

    return (
        <div>
            {/* Notice */}
            <p className="mb-4 text-sm leading-normal break-words text-ink">{t('body', { partner })}</p>

            {/* Answer */}
            <SetupChoices
                label={t('title', { partner })}
                choices={[
                    { value: 'accept', label: t('accept') },
                    { value: 'decline', label: t('decline') },
                ]}
                value={choice}
                onPick={pick}
            />
        </div>
    );
}
