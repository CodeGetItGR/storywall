'use client';

import { useCallback } from 'react';

import type { InvitationSetupDraft } from '@/hooks/useInvitationSetupDraft';
import type { InvitationSection } from '@/lib/invitation/sections';
import { extraFormSection } from '@/lib/invitationSetup/extras';
import { editSection, type SectionOf } from '@/lib/invitationSetup/sectionEdits';

// The section an extra's form fills in, and how the form changes it.
export function useInvitationSetupSection<T extends InvitationSection['type']>({ store, document }: InvitationSetupDraft, type: T) {
    const section = extraFormSection(document, type);
    const sectionId = section?.id ?? '';
    const edit = useCallback(
        (change: Parameters<typeof editSection<T>>[2]) => store.getState().sync(editSection(sectionId, type, change)),
        [sectionId, store, type],
    );

    return { section: section as SectionOf<T> | undefined, sectionId, edit };
}
