'use client';

import { useTranslations } from 'next-intl';

import { SetupPhotoButton } from '@/components/feed/setup/SetupPhotoButton';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// The photo at the top of the invitation: the event's cover.
export function PhotoStep({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.photos');
    const tVendors = useTranslations('Vendors.profile');
    const { cover, draft } = wizard;
    const hasPhoto = Boolean(draft.cover ?? draft.saved.event.coverMedia?.mediaUrl);
    const text = cover.uploading ? t('uploading') : hasPhoto ? t('change') : tVendors('bannerChoose');

    return <SetupPhotoButton text={text} plain={hasPhoto} problem={cover.error} disabled={cover.uploading} onPick={cover.pick} />;
}
