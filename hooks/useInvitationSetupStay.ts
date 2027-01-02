'use client';

import { useCallback, useState } from 'react';

import type { InvitationSetupDraft } from '@/hooks/useInvitationSetupDraft';
import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import { documentLink } from '@/lib/invitation/documentLink';
import { setItemField } from '@/lib/invitationSetup/sectionEdits';

const isLink = (typed: string) => documentLink(typed) !== null;

// How to reach a place to stay in the setup wizard. ensure: puts the place in the invitation before something is added to it.
// The website and the map link stay as typed here, and each is in the invitation only while it is a link.
export function useInvitationSetupStay(draft: InvitationSetupDraft, id: string, ensure: (id: string) => void) {
    const { store } = draft;
    const { section, sectionId } = useInvitationSetupSection(draft, 'accommodation');
    const stay = section?.data.items.find((item) => item.id === id);
    const [website, setTypedWebsite] = useState(stay?.website ?? '');
    const [mapLink, setTypedMapLink] = useState(stay?.mapUrl ?? '');

    const write = useCallback(
        (field: 'phone' | 'email' | 'website' | 'mapUrl', value: string) => {
            ensure(id);
            store.getState().sync(setItemField(sectionId, 'accommodation', id, field, value));
        },
        [ensure, id, sectionId, store],
    );
    const setPhone = useCallback((value: string) => write('phone', value), [write]);
    const setEmail = useCallback((value: string) => write('email', value), [write]);
    const setWebsite = useCallback(
        (value: string) => {
            setTypedWebsite(value);
            const link = documentLink(value) ?? '';
            if (link !== (stay?.website ?? '')) write('website', link);
        },
        [stay?.website, write],
    );
    const setMapLink = useCallback(
        (value: string) => {
            setTypedMapLink(value);
            const link = documentLink(value) ?? '';
            if (link !== (stay?.mapUrl ?? '')) write('mapUrl', link);
        },
        [stay?.mapUrl, write],
    );

    return { stay, website, mapLink, setPhone, setEmail, setWebsite, setMapLink, isLink };
}
