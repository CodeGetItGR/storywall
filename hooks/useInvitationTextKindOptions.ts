'use client';

import { useTranslations } from 'next-intl';

import { INVITATION_TEXT_KINDS, type InvitationTextKind } from '@/lib/adminInvitationTexts';

// KAN-344: the Invitation text / Photo prompt choices for the admin texts list and its drawer.
export function useInvitationTextKindOptions(): { value: InvitationTextKind; label: string }[] {
    const t = useTranslations('AdminPage.saveMyDate.texts');
    return INVITATION_TEXT_KINDS.map((value) => ({
        value,
        label: t(value === 'PHOTO_PROMPT' ? 'kinds.photoPrompt' : 'kinds.invitation'),
    }));
}
