'use client';

import { useCallback } from 'react';
import { useStore } from 'zustand';

import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import { photoFieldSlot, photoSlotKey } from '@/lib/invitation/photoSlots';
import { extraFormSection } from '@/lib/invitationSetup/extras';

// One partner's photo in the couple's section.
export function useInvitationSetupPersonPhoto({ draft, photos }: InvitationSetupWizard, partner: 'partnerA' | 'partnerB') {
    const section = extraFormSection(draft.document, 'coupleProfiles');
    const sectionId = section?.id ?? '';
    const key = photoSlotKey(photoFieldSlot(sectionId, `${partner}.photo`));
    const uploading = useStore(photos.uploads, (state) => key in state.uploads);

    const pick = useCallback((file: File) => void photos.upload(photoFieldSlot(sectionId, `${partner}.photo`), file), [partner, photos, sectionId]);

    return {
        hasPhoto: Boolean(section?.data[partner].photo),
        uploading,
        problem: photos.issue?.key === key ? photos.issue.problem : null,
        pick,
    };
}
