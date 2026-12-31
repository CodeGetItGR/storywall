'use client';

import { ScrollText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ChangeEvent, useCallback, useState } from 'react';

import { SignupAcceptanceCheckbox } from '@/components/legal/SignupAcceptanceCheckbox';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { useCommunityGuidelinesVersion } from '@/hooks/useCommunityGuidelinesVersion';
import { useTermsVersion } from '@/hooks/useTermsVersion';
import type { UploadConsent } from '@/hooks/useTrialUploadConsent';

// Before a visitor's first photo: the box a new account ticks. Mounted only while it is asked.
export function UploadConsentDialog({ changed, onAccept, onCancel }: UploadConsent) {
    const t = useTranslations('OAuthSignupAcceptance');
    const tEditor = useTranslations('FeedEditor');
    const tWizard = useTranslations('CreateEventPage.wizard.plan');
    const { data: termsVersion } = useTermsVersion();
    const { data: guidelinesVersion } = useCommunityGuidelinesVersion();
    const [accepted, setAccepted] = useState(false);
    const onAcceptedChange = useCallback((event: ChangeEvent<HTMLInputElement>) => setAccepted(event.target.checked), []);
    const isReady = accepted && Boolean(termsVersion && guidelinesVersion);
    const accept = useCallback(() => {
        if (accepted && termsVersion && guidelinesVersion) onAccept({ termsVersion, guidelinesVersion });
    }, [accepted, guidelinesVersion, onAccept, termsVersion]);

    return (
        <ConfirmActionModal
            open
            tone="default"
            icon={<ScrollText className="h-5 w-5" aria-hidden="true" />}
            iconTone="neutral"
            title={tEditor('addPhoto')}
            body={
                <div className="flex flex-col gap-3">
                    <SignupAcceptanceCheckbox checked={accepted} onChangeAction={onAcceptedChange} />
                    {/* A newer version since they were accepted */}
                    {changed && (
                        <p role="alert" className="text-xs text-destructive">
                            {t('changed')}
                        </p>
                    )}
                </div>
            }
            confirmLabel={tWizard('continue')}
            cancelLabel={t('cancel')}
            onCloseAction={onCancel}
            onConfirmAction={accept}
            confirmDisabled={!isReady}
        />
    );
}
