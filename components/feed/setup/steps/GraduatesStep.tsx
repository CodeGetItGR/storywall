'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { ListForm } from '@/components/feed/setup/extras/ListForm';
import { SetupPhotoButton } from '@/components/feed/setup/SetupPhotoButton';
import { useInvitationSetupGraduatePhoto } from '@/hooks/useInvitationSetupGraduatePhoto';
import { usePhotoProblemText } from '@/hooks/usePhotoProblemText';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// The graduates at the top of the invitation, where other events have their cover photo.
export function GraduatesStep({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const photo = useCallback(
        (id: string, ensure: (id: string) => void) => <GraduatePhoto wizard={wizard} id={id} ensure={ensure} />,
        [wizard],
    );

    return (
        <ListForm
            wizard={wizard}
            type="feedCover"
            first={t('name')}
            second={t('degree')}
            add={t('addGraduate')}
            oneLine
            locked={wizard.uploading}
            extra={photo}
        />
    );
}

function GraduatePhoto({ wizard, id, ensure }: SetupFormProps & { id: string; ensure: (id: string) => void }) {
    const t = useTranslations('InvitationEditor.photos');
    const tVendors = useTranslations('Vendors.profile');
    const describe = usePhotoProblemText();
    const { uploading, hasPhoto, problem, pick } = useInvitationSetupGraduatePhoto(wizard, id, ensure);

    return (
        <SetupPhotoButton
            text={uploading ? t('uploading') : hasPhoto ? t('change') : tVendors('bannerChoose')}
            plain={hasPhoto}
            problem={problem && describe(problem)}
            disabled={wizard.uploading}
            onPick={pick}
        />
    );
}
