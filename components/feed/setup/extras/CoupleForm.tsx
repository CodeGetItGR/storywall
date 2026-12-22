'use client';

import { useTranslations } from 'next-intl';

import { SetupPhotoButton } from '@/components/feed/setup/SetupPhotoButton';
import { useInvitationSetupPersonPhoto } from '@/hooks/useInvitationSetupPersonPhoto';
import { extraFormSection } from '@/lib/invitationSetup/extras';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// A photo of each of the two.
export function CoupleForm({ wizard }: SetupFormProps) {
    return (
        <div className="grid grid-cols-2 gap-2.5">
            <PersonPhoto wizard={wizard} partner="partnerA" name={wizard.draft.values.names[0]} />
            <PersonPhoto wizard={wizard} partner="partnerB" name={wizard.draft.values.names[1]} />
        </div>
    );
}

function PersonPhoto({ wizard, partner, name }: SetupFormProps & { partner: 'partnerA' | 'partnerB'; name: string }) {
    const t = useTranslations('Vendors.credit');
    const tPhotos = useTranslations('InvitationEditor.photos');
    const photo = useInvitationSetupPersonPhoto(wizard, partner);
    const role = extraFormSection(wizard.draft.document, 'coupleProfiles')?.data[partner].role ?? '';
    const who = name.trim() || role || tPhotos('empty');

    return (
        <SetupPhotoButton
            text={photo.uploading ? tPhotos('uploading') : who}
            label={t('photo', { name: who })}
            problem={photo.problem && tPhotos(`errors.${photo.problem}`)}
            disabled={photo.uploading}
            onPick={photo.pick}
        />
    );
}
