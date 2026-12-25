'use client';

import { useCallback, useState } from 'react';

import type { InvitationSetupDraft } from '@/hooks/useInvitationSetupDraft';
import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import { documentLink } from '@/lib/invitation/documentLink';
import { setItemField } from '@/lib/invitationSetup/sectionEdits';

const isLink = (typed: string) => documentLink(typed) !== null;

// How to reach a place to stay in the setup wizard. ensure: puts the place in the invitation before something is added to it.
// The website stays as typed here, and is in the invitation only while it is a link.
export function useInvitationSetupStay(draft: InvitationSetupDraft, id: string, ensure: (id: string) => void) {
    const { store } = draft;
    const { section, sectionId } = useInvitationSetupSection(draft, 'accommodation');
    const stay = section?.data.items.find((item) => item.id === id);
    const [website, setTyped] = useState(stay?.website ?? '');

    const write = useCallback(
        (field: 'phone' | 'email' | 'website', value: string) => {
            ensure(id);
            store.getState().sync(setItemField(sectionId, 'accommodation', id, field, value));
        },
        [ensure, id, sectionId, store],
    );
    const setPhone = useCallback((value: string) => write('phone', value), [write]);
    const setEmail = useCallback((value: string) => write('email', value), [write]);
    const setWebsite = useCallback(
        (value: string) => {
            setTyped(value);
            const link = documentLink(value) ?? '';
            if (link !== (stay?.website ?? '')) write('website', link);
        },
        [stay?.website, write],
    );

    return { stay, website, setPhone, setEmail, setWebsite, isLink };
}
