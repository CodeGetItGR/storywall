'use client';

import { useCallback } from 'react';
import { useStore } from 'zustand';

import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import { photoFieldSlot, photoSlotKey } from '@/lib/invitation/photoSlots';
import { extraFormSection, setPartnerNames } from '@/lib/invitationSetup/extras';

// One partner's photo in the couple's section. With a photo in it, the section also gets the partners' names.
export function useInvitationSetupPersonPhoto({ draft, photos }: InvitationSetupWizard, partner: 'partnerA' | 'partnerB') {
    const { store, document, values, context } = draft;
    const section = extraFormSection(document, 'coupleProfiles');
    const sectionId = section?.id ?? '';
    const key = photoSlotKey(photoFieldSlot(sectionId, `${partner}.photo`));
    const uploading = useStore(photos.uploads, (state) => key in state.uploads);

    const pick = useCallback(
        async (file: File) => {
            await photos.upload(photoFieldSlot(sectionId, `${partner}.photo`), file);
            store.getState().sync(setPartnerNames(values.names, values.names, context.copy));
        },
        [context.copy, partner, photos, sectionId, store, values.names],
    );

    return {
        hasPhoto: Boolean(section?.data[partner].photo),
        uploading,
        problem: photos.issue?.key === key ? photos.issue.problem : null,
        pick,
    };
}
