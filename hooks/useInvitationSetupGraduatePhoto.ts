'use client';

import { useCallback } from 'react';
import { useStore } from 'zustand';

import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import { graduatePhotoSlot } from '@/lib/feedGraduates';
import { photoSlotKey } from '@/lib/invitation/photoSlots';
import { extraFormSection } from '@/lib/invitationSetup/extras';

// One graduate's photo at the top of the invitation. ensure: puts a graduate with nothing typed yet in it first.
export function useInvitationSetupGraduatePhoto({ draft, photos }: InvitationSetupWizard, id: string, ensure: (id: string) => void) {
    const cover = extraFormSection(draft.document, 'feedCover');
    const coverId = cover?.id ?? '';
    const key = photoSlotKey(graduatePhotoSlot(coverId, id));
    const uploading = useStore(photos.uploads, (state) => key in state.uploads);
    const pick = useCallback(
        (file: File) => {
            ensure(id);
            void photos.upload(graduatePhotoSlot(coverId, id), file);
        },
        [coverId, ensure, id, photos],
    );

    return {
        hasPhoto: Boolean(cover?.data.graduates?.find((graduate) => graduate.id === id)?.photo),
        uploading,
        problem: photos.issue?.key === key ? photos.issue.problem : null,
        pick,
    };
}
